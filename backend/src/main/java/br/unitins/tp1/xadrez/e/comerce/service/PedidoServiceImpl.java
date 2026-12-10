package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.CupomValidacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CupomValidacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.MePedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoPreviaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.CheckoutMapper;
import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
import br.unitins.tp1.xadrez.e.comerce.model.EnderecoPedido;
import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class PedidoServiceImpl implements PedidoService {

    private static final int MAX_PEDIDOS_POR_EXECUCAO = 100;

    @Inject
    PedidoRepository repository;

    @Inject
    PedidoItemRepository pedidoItemRepository;

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    @Inject
    CupomDescontoRepository cupomRepository;

    @Inject
    EnderecoRepository enderecoRepository;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    EstoqueService estoqueService;

    @Inject
    PedidoEmailOutboxService pedidoEmailOutboxService;

    static final BigDecimal FRETE_PADRAO = BigDecimal.valueOf(20);
    static final BigDecimal TAXA = new BigDecimal("0.05");

    static final String PENDENCIA_CADASTRO = "Complete nome, CPF e telefone em Minha conta.";
    static final String PENDENCIA_CADASTRAR_ENDERECO = "Cadastre um endereço de entrega.";
    static final String PENDENCIA_ESCOLHER_ENDERECO = "Escolha o endereço de entrega.";

    @Override
    public List<Pedido> findAll(int page, int pageSize) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(pageSize, 1);
        return repository.findPageAllWithItems(safePage, safeSize);
    }

    @Override
    public long count() {
        return repository.count();
    }

    @Override
    public Pedido findById(Long id) {
        Pedido pedido = repository.findByIdWithItems(id);

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        return pedido;
    }

    @Override
    public List<Pedido> findByUsuarioId(Long usuarioId, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(size, 1);
        return repository.findPageByUsuarioIdWithItems(usuarioId, safePage, safeSize);
    }

    @Override
    @Transactional
    public Pedido create(PedidoRequestDTO dto) {
        validarItens(dto.items());

        Usuario usuario = usuarioRepository.findById(dto.usuarioId());

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        if (!usuario.isCadastroCompleto()) {
            throw new WebApplicationException(
                    "Você precisa completar seu cadastro antes de fazer um pedido",
                    Response.Status.PRECONDITION_FAILED);
        }

        // Na prévia a falta de endereço é pendência; no pedido real é erro, com o mesmo texto.
        if (dto.enderecoId() == null) {
            throw new BadRequestException(PENDENCIA_ESCOLHER_ENDERECO);
        }
        Endereco endereco = resolverEndereco(usuario, dto.enderecoId());

        CalculoPedido calculo = calcular(usuario, dto.items(), dto.cupomCodigo());

        // Baixa atômica; sem estoque vira 400 e a transação inteira é desfeita.
        estoqueService.baixar(calculo);

        Pedido pedido = new Pedido();
        pedido.setUsuario(usuario);
        pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        // Snapshot do endereço: o pedido não muda se o cliente editar o endereço depois.
        pedido.setEnderecoPedido(EnderecoPedido.de(endereco, null));
        pedido.setCupom(calculo.cupom());

        repository.persist(pedido);

        List<PedidoItem> items = new ArrayList<>();
        for (CalculoPedido.Linha linha : calculo.linhas()) {
            PedidoItem item = new PedidoItem();
            item.setPedido(pedido);
            item.setJogo(linha.jogo());
            item.setQuantidade(linha.quantidade());
            item.setPrecoUnitario(linha.precoUnitario());
            // Retrato do conjunto no momento da compra (não muda se o admin trocar depois).
            item.setJogoNome(linha.jogo().getNome());
            item.setImagem(linha.jogo().imagemPrincipal());

            pedidoItemRepository.persist(item);
            items.add(item);
        }

        pedido.setItems(items);
        pedido.setSubtotal(calculo.subtotal());
        pedido.setDesconto(calculo.desconto());
        pedido.setFrete(calculo.frete());
        pedido.setTaxas(calculo.taxas());
        pedido.setValorTotal(calculo.valorTotal());

        pedidoEmailOutboxService.registrar(EventoPedidoEmailTipo.PEDIDO_CRIADO, pedido);
        return pedido;
    }

    /**
     * Única regra de cálculo do checkout (cupom, preço, subtotal, desconto, frete, taxas e
     * total). Usada pelo POST /me/pedidos, pela prévia e pela validação de cupom. Só lê.
     */
    @Override
    public CalculoPedido calcular(Usuario usuario, List<PedidoItemRequestDTO> itens, String cupomCodigo) {
        validarItens(itens);

        CupomDesconto cupom = resolverCupom(usuario, cupomCodigo);

        List<CalculoPedido.Linha> linhas = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (PedidoItemRequestDTO itemDto : itens) {
            JogoXadrez jogo = jogoXadrezRepository.findById(itemDto.jogoId());

            if (jogo == null) {
                throw new NotFoundException("Jogo não encontrado");
            }

            if (itemDto.quantidade() <= 0) {
                throw new WebApplicationException("Quantidade deve ser maior que zero", Response.Status.BAD_REQUEST);
            }

            BigDecimal precoUnitario = MoneyUtil.scale(BigDecimal.valueOf(jogo.getPreco()));
            BigDecimal totalItem = precoUnitario.multiply(BigDecimal.valueOf(itemDto.quantidade()));
            linhas.add(new CalculoPedido.Linha(jogo, itemDto.quantidade(), precoUnitario, MoneyUtil.scale(totalItem)));

            subtotal = subtotal.add(totalItem);
        }

        BigDecimal desconto = cupom == null ? MoneyUtil.scale(BigDecimal.ZERO) : cupom.calcularDesconto(subtotal);

        BigDecimal frete = MoneyUtil.scale(FRETE_PADRAO);
        if (cupom != null && cupom.getTipo() == TipoCupomDesconto.FRETEGRATIS) {
            frete = MoneyUtil.scale(BigDecimal.ZERO);
        }

        BigDecimal taxas = MoneyUtil.scale(subtotal.multiply(TAXA));

        return new CalculoPedido(
                List.copyOf(linhas),
                cupom,
                MoneyUtil.scale(subtotal),
                desconto,
                frete,
                taxas,
                MoneyUtil.scale(subtotal.subtract(desconto).add(frete).add(taxas)));
    }

    @Override
    @Transactional
    public PedidoPreviaResponseDTO previa(Usuario usuario, MePedidoRequestDTO dto) {
        CalculoPedido calculo = calcular(usuario, dto.items(), dto.cupomCodigo());

        if (dto.enderecoId() != null) {
            // Mesmos erros do pedido real: 404 inexistente, 400 de outro usuário.
            resolverEndereco(usuario, dto.enderecoId());
        }

        List<String> pendencias = new ArrayList<>();
        if (!usuario.isCadastroCompleto() && !usuario.dadosPessoaisCompletos()) {
            pendencias.add(PENDENCIA_CADASTRO);
        }
        if (dto.enderecoId() == null) {
            boolean temEndereco = enderecoRepository.findByUsuarioId(usuario.getId()).firstResult() != null;
            pendencias.add(temEndereco ? PENDENCIA_ESCOLHER_ENDERECO : PENDENCIA_CADASTRAR_ENDERECO);
        }
        pendencias.addAll(estoqueService.pendencias(calculo));

        return CheckoutMapper.toPreviaDTO(calculo, usuario.isCadastroCompleto(), pendencias);
    }

    @Override
    @Transactional
    public CupomValidacaoResponseDTO validarCupom(Usuario usuario, CupomValidacaoRequestDTO dto) {
        return CheckoutMapper.toCupomValidacaoDTO(calcular(usuario, dto.items(), dto.codigo()));
    }

    /** Sem código: sem cupom. Código desconhecido: 404. Cupom que não vale: 400 com o motivo. */
    private CupomDesconto resolverCupom(Usuario usuario, String cupomCodigo) {
        if (cupomCodigo == null || cupomCodigo.isBlank()) {
            return null;
        }
        CupomDesconto cupom = cupomRepository.find("codigo", cupomCodigo).firstResult();
        if (cupom == null) {
            throw new NotFoundException("Cupom não encontrado.");
        }
        validarCupom(cupom, usuario);
        return cupom;
    }

    private Endereco resolverEndereco(Usuario usuario, Long enderecoId) {
        Endereco endereco = enderecoRepository.findById(enderecoId);
        if (endereco == null) {
            throw new NotFoundException("Endereço não encontrado");
        }
        if (!endereco.getUsuario().getId().equals(usuario.getId())) {
            throw new BadRequestException("Endereço não pertence a este usuário");
        }
        return endereco;
    }

    @Override
    @Transactional
    public Pedido cancel(Long usuarioId, Long pedidoId) {
        Pedido pedido = repository.findByUsuarioAndIdForUpdate(usuarioId, pedidoId);

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        if (PedidoStatus.AGUARDANDO_PAGAMENTO.equals(pedido.getStatus())) {
            estoqueService.devolver(pedido);
            pedido.setStatus(PedidoStatus.CANCELADO);
            return pedido;
        }

        if (PedidoStatus.PAGO.equals(pedido.getStatus())) {
            Pagamento pagamento = pagamentoService.findByPedidoId(pedidoId);
            if (pagamento == null || pagamento.getStatus() != PagamentoStatus.AUTORIZADO) {
                throw new WebApplicationException("Não é possível cancelar este pedido porque o pagamento ainda não foi autorizado", Response.Status.BAD_REQUEST);
            }
            pagamentoService.simularEstorno(pedidoId);
            return pedido;
        }

        throw new WebApplicationException("Não é possível cancelar o pedido no status atual", Response.Status.BAD_REQUEST);
    }

    @Override
    @Transactional
    public int expirarPedidosNaoPagos(LocalDateTime agora) {
        LocalDateTime limite = agora.minus(Pedido.PRAZO_PAGAMENTO);
        List<Long> ids = repository.findIdsAguardandoPagamentoAte(limite, MAX_PEDIDOS_POR_EXECUCAO);
        int expirados = 0;

        for (Long id : ids) {
            Pedido pedido = repository.findByIdForUpdate(id);
            if (pedido == null
                    || pedido.getStatus() != PedidoStatus.AGUARDANDO_PAGAMENTO
                    || pedido.getDataCadastro() == null
                    || pedido.dataLimitePagamento().isAfter(agora)) {
                continue;
            }

            Pagamento pagamento = pedido.getPagamento();
            if (pagamento != null && pagamento.getStatus() == PagamentoStatus.AUTORIZADO) {
                continue;
            }

            estoqueService.devolver(pedido);
            pedido.setStatus(PedidoStatus.CANCELADO);
            expirados++;
        }

        return expirados;
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Pedido pedido = repository.findById(id);

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        repository.delete(pedido);
    }

    @Override
    @Transactional
    public void simularEnvio(Long pedidoId) {
        Pedido pedido = obterPedidoParaTransicao(pedidoId);
        if (!PedidoStatus.PAGO.equals(pedido.getStatus())) {
            throw new WebApplicationException(
                    "Somente pedidos pagos podem ser enviados",
                    Response.Status.BAD_REQUEST);
        }
        pedido.setStatus(PedidoStatus.ENVIADO_PARA_ENTREGA);
        pedidoEmailOutboxService.registrar(EventoPedidoEmailTipo.PEDIDO_ENVIADO, pedido);
    }

    @Override
    @Transactional
    public void simularEntrega(Long pedidoId) {
        Pedido pedido = obterPedidoParaTransicao(pedidoId);
        if (!PedidoStatus.ENVIADO_PARA_ENTREGA.equals(pedido.getStatus())) {
            throw new WebApplicationException(
                    "Somente pedidos enviados podem ser entregues",
                    Response.Status.BAD_REQUEST);
        }
        pedido.setStatus(PedidoStatus.ENTREGUE);
        pedidoEmailOutboxService.registrar(EventoPedidoEmailTipo.PEDIDO_ENTREGUE, pedido);
    }

    private Pedido obterPedidoParaTransicao(Long pedidoId) {
        Pedido pedido = repository.findById(pedidoId);
        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }
        return pedido;
    }

    private void validarItens(List<PedidoItemRequestDTO> items) {
        if (items == null || items.isEmpty()) {
            throw new WebApplicationException("Pedido deve conter ao menos um item", Response.Status.BAD_REQUEST);
        }
    }

    private void validarCupom(CupomDesconto cupom, Usuario usuario) {
        if (cupom == null) {
            return;
        }

        if (!cupom.isAtivo()) {
            throw new BadRequestException("Cupom inativo");
        }

        LocalDate dataValidade = cupom.getDataValidade();
        if (dataValidade != null && LocalDate.now().isAfter(dataValidade)) {
            throw new BadRequestException("Cupom expirado");
        }

        Integer usoMaximo = cupom.getUsoMaximo();
        Integer usosRealizados = cupom.getUsosRealizados() != null ? cupom.getUsosRealizados() : 0;
        if (usoMaximo != null && usosRealizados >= usoMaximo) {
            throw new BadRequestException("Cupom esgotado");
        }

        if (cupom.isPorUsuario() && usuario != null) {
            long usosDoUsuario = repository.countByUsuarioAndCupom(usuario, cupom);
            if (usosDoUsuario > 0) {
                throw new BadRequestException("Você já utilizou este cupom");
            }
        }
    }

}
