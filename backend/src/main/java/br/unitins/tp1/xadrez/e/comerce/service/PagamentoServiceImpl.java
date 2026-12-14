package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.Random;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoBoletoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoCreditoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoDebitoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoBoleto;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoCartaoCredito;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoCartaoDebito;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoPix;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPix;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPix.ConsultaPix;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPix.ResultadoEstorno;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPixException;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewaysPix;
import br.unitins.tp1.xadrez.e.comerce.pix.StatusPixGateway;
import io.quarkus.panache.common.Sort;
import org.jboss.logging.Logger;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class PagamentoServiceImpl implements PagamentoService {

    private static final String TIPO_PIX = "PIX";
    private static final String TIPO_CARTAO_CREDITO = "CARTAO_CREDITO";
    private static final String TIPO_CARTAO_DEBITO = "CARTAO_DEBITO";
    private static final String TIPO_BOLETO = "BOLETO";

    @Inject
    PagamentoRepository repository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    CupomDescontoRepository cupomRepository;

    @Inject
    EstoqueService estoqueService;

    @Inject
    PedidoEmailOutboxService pedidoEmailOutboxService;

    @Inject
    GatewaysPix gateways;

    private static final Logger LOG = Logger.getLogger(PagamentoServiceImpl.class);

    @Override
    public List<Pagamento> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Pagamento findById(Long id) {
        Pagamento pagamento = repository.findById(id);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        return pagamento;
    }

    @Override
    public Pagamento findByPedidoId(Long pedidoId) {
        Pagamento pagamento = repository.findByPedidoId(pedidoId);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        return pagamento;
    }

    @Override
    @Transactional
    public Pagamento create(PagamentoRequestDTO dto) {
        Pedido pedido = pedidoRepository.findById(dto.pedidoId());

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        Pagamento existente = repository.findByPedidoId(dto.pedidoId());
        if (existente != null) {
            throw new WebApplicationException("Já existe pagamento para este pedido", Response.Status.CONFLICT);
        }

        Pagamento pagamento = criarPagamento(dto);
        pagamento.setPedido(pedido);
        preencherCamposComuns(pagamento, dto);

        repository.persist(pagamento);
        return pagamento;
    }

    @Override
    @Transactional
    public void update(Long id, PagamentoRequestDTO dto) {
        Pagamento pagamento = repository.findById(id);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        Pedido pedido = pedidoRepository.findById(dto.pedidoId());

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        Pagamento existente = repository.findByPedidoId(dto.pedidoId());
        if (existente != null && !existente.getId().equals(id)) {
            throw new WebApplicationException("Já existe pagamento para este pedido", Response.Status.CONFLICT);
        }

        pagamento.setPedido(pedido);
        Pagamento novoTipo = criarPagamento(dto);
        if (!pagamento.getClass().equals(novoTipo.getClass())) {
            throw new WebApplicationException("Não é permitido alterar o tipo do pagamento", Response.Status.BAD_REQUEST);
        }

        preencherCamposComuns(pagamento, dto);
        preencherCamposEspecificos(pagamento, dto);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Pagamento pagamento = repository.findById(id);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        repository.delete(pagamento);
    }

    @Override
    public java.util.List<Pagamento> findByUsuarioId(Long usuarioId) {
        return repository.findByUsuarioId(usuarioId);
    }

    @Override
    @Transactional
    public void estornar(Long id) {
        Pagamento pagamento = repository.findById(id);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }
        pagamento.setStatus(PagamentoStatus.ESTORNADO);
    }

    private Pagamento criarPagamento(PagamentoRequestDTO dto) {
        if (dto.tipo() == null) {
            throw new WebApplicationException("tipo é obrigatório", Response.Status.BAD_REQUEST);
        }

        String tipo = dto.tipo().trim().toUpperCase();

        return switch (tipo) {
            case TIPO_PIX -> {
                PagamentoPix pix = new PagamentoPix();
                pix.setChavePix(dto.chavePix());
                yield pix;
            }
            case TIPO_CARTAO_CREDITO -> {
                PagamentoCartaoCredito credito = new PagamentoCartaoCredito();
                credito.setBandeira(dto.bandeira());
                credito.setParcelas(dto.parcelas());
                credito.setNomeTitular(dto.nomeTitular());
                credito.setUltimosDigitos(dto.ultimosDigitos());
                yield credito;
            }
            case TIPO_CARTAO_DEBITO -> {
                PagamentoCartaoDebito debito = new PagamentoCartaoDebito();
                debito.setBanco(dto.banco());
                debito.setNomeTitular(dto.nomeTitular());
                debito.setUltimosDigitos(dto.ultimosDigitos());
                yield debito;
            }
            case TIPO_BOLETO -> {
                PagamentoBoleto boleto = new PagamentoBoleto();
                boleto.setLinhaDigitavel(dto.linhaDigitavel());
                boleto.setDataVencimento(dto.dataVencimento());
                yield boleto;
            }
            default -> throw new WebApplicationException("Tipo de pagamento inválido", Response.Status.BAD_REQUEST);
        };
    }

    private void preencherCamposComuns(Pagamento pagamento, PagamentoRequestDTO dto) {
        pagamento.setStatus(dto.status());
        pagamento.setIdentificadorTransacao(dto.identificadorTransacao());
        pagamento.setValor(dto.valor());
        pagamento.setDataConfirmacao(dto.dataConfirmacao());
    }

    private void preencherCamposEspecificos(Pagamento pagamento, PagamentoRequestDTO dto) {
        if (pagamento instanceof PagamentoPix pix) {
            pix.setChavePix(dto.chavePix());
        } else if (pagamento instanceof PagamentoCartaoCredito credito) {
            credito.setBandeira(dto.bandeira());
            credito.setParcelas(dto.parcelas());
            credito.setNomeTitular(dto.nomeTitular());
            credito.setUltimosDigitos(dto.ultimosDigitos());
        } else if (pagamento instanceof PagamentoCartaoDebito debito) {
            debito.setBanco(dto.banco());
            debito.setNomeTitular(dto.nomeTitular());
            debito.setUltimosDigitos(dto.ultimosDigitos());
        } else if (pagamento instanceof PagamentoBoleto boleto) {
            boleto.setLinhaDigitavel(dto.linhaDigitavel());
            boleto.setDataVencimento(dto.dataVencimento());
        }
    }

    @Override
    @Transactional
    public Pagamento processarPagamento(Long pedidoId, PagamentoDTO dto) {
        // Busca o pedido (com lock: evita duas cobranças simultâneas para o mesmo pedido)
        Pedido pedido = pedidoRepository.findByIdForUpdate(pedidoId);
        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        // Verifica se o pedido está em estado correto para pagamento
        if (!PedidoStatus.AGUARDANDO_PAGAMENTO.equals(pedido.getStatus())) {
            throw new WebApplicationException("Pedido não está em estado de aguardando pagamento", 
                Response.Status.BAD_REQUEST);
        }
        if (!LocalDateTime.now().isBefore(pedido.dataLimitePagamento())) {
            throw new WebApplicationException("O prazo para pagamento deste pedido expirou.",
                    Response.Status.BAD_REQUEST);
        }

        // Uma tentativa recusada (ou um Pix vencido) pode ser substituída; nos demais estados,
        // evita duplicidade.
        Pagamento existente = repository.findByPedidoId(pedidoId);
        if (existente != null) {
            if (!podeSerSubstituido(existente)) {
                throw new WebApplicationException("Já existe pagamento para este pedido",
                        Response.Status.CONFLICT);
            }
            if (existente.getStatus() == PagamentoStatus.AUTORIZADO) {
                // O Pix "vencido" foi pago no último instante: o pedido já está pago.
                return existente;
            }
            repository.delete(existente);
            repository.flush();
        }

        // Cria o pagamento de acordo com o tipo
        Pagamento pagamento = criarPagamentoDoCiclo(dto);
        
        // Define valores comuns
        pagamento.setPedido(pedido);
        pagamento.setValor(pedido.getValorTotal());
        pagamento.setValorCobrado(pedido.getValorTotal());
        pagamento.setGateway(GatewayPix.SIMULADO);
        pagamento.setStatus(PagamentoStatus.PENDENTE);
        pagamento.setIdentificadorTransacao(UUID.randomUUID().toString());

        // Popula dados específicos por tipo
        preencherDadosPorTipo(pagamento, dto);

        // Persiste e retorna
        repository.persist(pagamento);
        return pagamento;
    }

    /**
     * RECUSADO sempre; Pix PENDENTE só depois de vencido. Antes de descartar um Pix vencido do
     * Mercado Pago, consulta o gateway: se ele foi pago no último instante, confirma o pedido.
     */
    private boolean podeSerSubstituido(Pagamento existente) {
        if (existente.getStatus() == PagamentoStatus.RECUSADO) {
            return true;
        }
        if (!(existente instanceof PagamentoPix pix) || !pix.isPixExpirado(OffsetDateTime.now())) {
            return false;
        }
        if (GatewayPix.MERCADOPAGO.equals(pix.getGateway())) {
            ConsultaPix consulta;
            try {
                consulta = gateways.doPagamento(pix.getGateway()).consultar(pix.getIdentificadorTransacao());
            } catch (GatewayPixException e) {
                throw paraHttp(e);
            }
            aplicarSituacaoGateway(pix.getId(), consulta);
            return pix.getStatus() != PagamentoStatus.PENDENTE || consulta.status() == StatusPixGateway.PENDENTE;
        }
        return true;
    }

    @Override
    @Transactional
    public void simularConfirmacao(Long pedidoId) {
        Pedido pedido = pedidoRepository.findByIdForUpdate(pedidoId);
        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }
        Pagamento pagamento = repository.findByPedidoId(pedidoId);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado para este pedido");
        }
        exigirSimulado(pagamento);
        if (pagamento.getStatus() != PagamentoStatus.PENDENTE) {
            throw new WebApplicationException("Somente pagamentos pendentes podem ser confirmados",
                    Response.Status.BAD_REQUEST);
        }
        if (pedido.getStatus() != PedidoStatus.AGUARDANDO_PAGAMENTO) {
            throw new WebApplicationException("Somente pedidos aguardando pagamento podem ser confirmados",
                    Response.Status.BAD_REQUEST);
        }
        if (!LocalDateTime.now().isBefore(pedido.dataLimitePagamento())) {
            throw new WebApplicationException("O prazo para pagamento deste pedido expirou.",
                    Response.Status.BAD_REQUEST);
        }
        confirmarPagamento(pedido, pagamento);
    }

    /**
     * Confirmação comum (simulada ou vinda do gateway): pagamento AUTORIZADO, pedido PAGO,
     * e-mail PAGAMENTO_APROVADO pelo outbox e uso do cupom. O chamador já validou os estados.
     */
    private void confirmarPagamento(Pedido pedido, Pagamento pagamento) {
        pagamento.setStatus(PagamentoStatus.AUTORIZADO);
        pagamento.setDataConfirmacao(LocalDateTime.now());

        pedido.setStatus(PedidoStatus.PAGO);
        pedidoEmailOutboxService.registrar(EventoPedidoEmailTipo.PAGAMENTO_APROVADO, pedido);

        // Atualiza uso do cupom se o pedido tiver um cupom associado
        if (pedido.getCupom() != null) {
            CupomDesconto cupom = pedido.getCupom();
            Integer usosAtual = cupom.getUsosRealizados() != null ? cupom.getUsosRealizados() : 0;
            cupom.setUsosRealizados(usosAtual + 1);
            cupomRepository.persist(cupom);
        }
    }

    @Override
    @Transactional
    public void simularRecusa(Long pedidoId) {
        Pedido pedido = pedidoRepository.findByIdForUpdate(pedidoId);
        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }
        Pagamento pagamento = repository.findByPedidoId(pedidoId);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado para este pedido");
        }
        exigirSimulado(pagamento);
        if (pagamento.getStatus() != PagamentoStatus.PENDENTE) {
            throw new WebApplicationException("Somente pagamentos pendentes podem ser recusados",
                    Response.Status.BAD_REQUEST);
        }
        if (pedido.getStatus() != PedidoStatus.AGUARDANDO_PAGAMENTO) {
            throw new WebApplicationException("Somente pedidos aguardando pagamento podem ser recusados",
                    Response.Status.BAD_REQUEST);
        }

        // Pedido continua AGUARDANDO_PAGAMENTO para permitir nova tentativa.
        pagamento.setStatus(PagamentoStatus.RECUSADO);
        pedidoEmailOutboxService.registrar(EventoPedidoEmailTipo.PAGAMENTO_RECUSADO, pedido);
    }

    @Override
    @Transactional
    public ResultadoEstorno simularEstorno(Long pedidoId) {
        // Lock no pedido durante o reembolso: dois cliques não disparam dois reembolsos.
        Pedido pedido = pedidoRepository.findByIdForUpdate(pedidoId);
        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }
        Pagamento pagamento = repository.findByPedidoId(pedidoId);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado para este pedido");
        }

        if (GatewayPix.MERCADOPAGO.equals(pagamento.getGateway())
                && pagamento.getStatus() != PagamentoStatus.ESTORNADO) {
            if (pagamento.getStatus() != PagamentoStatus.AUTORIZADO) {
                throw new WebApplicationException("Somente pagamentos aprovados podem ser estornados.",
                        Response.Status.BAD_REQUEST);
            }
            GatewayPix gateway = gateways.doPagamento(pagamento.getGateway());
            try {
                ResultadoEstorno resultado = gateway
                        .estornar(pagamento.getIdentificadorTransacao(), UUID.randomUUID().toString())
                        .resultado();
                if (resultado == ResultadoEstorno.EM_PROCESSAMENTO) {
                    return resultado;
                }
            } catch (GatewayPixException e) {
                // Recusa pode ser "já reembolsado": confere a situação real antes de devolver erro.
                if (e.isRecusado() && jaEstornadoNoGateway(gateway, pagamento)) {
                    aplicarEstornoLocal(pedido, pagamento);
                    return ResultadoEstorno.APROVADO;
                }
                throw paraHttp(e);
            }
        }

        aplicarEstornoLocal(pedido, pagamento);
        return ResultadoEstorno.APROVADO;
    }

    private boolean jaEstornadoNoGateway(GatewayPix gateway, Pagamento pagamento) {
        try {
            return gateway.consultar(pagamento.getIdentificadorTransacao()).status() == StatusPixGateway.ESTORNADO;
        } catch (GatewayPixException e) {
            return false;
        }
    }

    private void aplicarEstornoLocal(Pedido pedido, Pagamento pagamento) {
        // Devolve o estoque antes de mudar o status (só se o pedido ainda não foi enviado
        // e não estava cancelado/estornado: estorno repetido não devolve duas vezes).
        estoqueService.devolver(pedido);
        pagamento.setStatus(PagamentoStatus.ESTORNADO);
        pedido.setStatus(PedidoStatus.ESTORNADO);
    }

    @Override
    @Transactional
    public boolean aplicarSituacaoGateway(Long pagamentoId, ConsultaPix consulta) {
        // Trava o pedido ANTES de ler o pagamento (mesma ordem dos demais fluxos): assim o
        // status lido é o mais recente e webhook + reconciliação simultâneos não duplicam nada.
        Long pedidoId = repository.findPedidoIdDoPagamento(pagamentoId);
        if (pedidoId == null || consulta == null || consulta.status() == null) {
            return false;
        }
        Pedido pedido = pedidoRepository.findByIdForUpdate(pedidoId);
        Pagamento pagamento = repository.findById(pagamentoId);
        if (pedido == null || pagamento == null) {
            return false;
        }

        switch (consulta.status()) {
            case APROVADO -> {
                if (pagamento.getStatus() != PagamentoStatus.PENDENTE) {
                    return false;
                }
                if (!confereComCobranca(pagamento, pedido, consulta)) {
                    LOG.warnf("Pix aprovado %s não confere com o pagamento %d (valor/referência); ignorado",
                            consulta.idExterno(), pagamento.getId());
                    return false;
                }
                if (pedido.getStatus() != PedidoStatus.AGUARDANDO_PAGAMENTO) {
                    LOG.warnf("Pix aprovado para o pedido %d em %s: exige estorno manual pelo admin",
                            pedido.getId(), pedido.getStatus());
                    pagamento.setStatus(PagamentoStatus.AUTORIZADO);
                    pagamento.setDataConfirmacao(LocalDateTime.now());
                    return true;
                }
                confirmarPagamento(pedido, pagamento);
                return true;
            }
            case RECUSADO, CANCELADO -> {
                if (pagamento.getStatus() != PagamentoStatus.PENDENTE) {
                    return false;
                }
                // Mesmo estado do "recusado" simulado: o cliente pode "Tentar outro pagamento".
                pagamento.setStatus(PagamentoStatus.RECUSADO);
                if (consulta.status() == StatusPixGateway.RECUSADO
                        && pedido.getStatus() == PedidoStatus.AGUARDANDO_PAGAMENTO) {
                    pedidoEmailOutboxService.registrar(EventoPedidoEmailTipo.PAGAMENTO_RECUSADO, pedido);
                }
                return true;
            }
            case ESTORNADO -> {
                if (pagamento.getStatus() != PagamentoStatus.AUTORIZADO) {
                    return false;
                }
                aplicarEstornoLocal(pedido, pagamento);
                return true;
            }
            default -> {
                return false;
            }
        }
    }

    /** O gateway devolveu o mesmo pedido e o valor que cobramos? */
    private static boolean confereComCobranca(Pagamento pagamento, Pedido pedido, ConsultaPix consulta) {
        boolean referenciaOk = consulta.referenciaExterna() == null
                || consulta.referenciaExterna().equals(String.valueOf(pedido.getId()));
        BigDecimal cobrado = pagamento.getValorCobrado() != null ? pagamento.getValorCobrado() : pagamento.getValor();
        boolean valorOk = consulta.valor() == null || cobrado == null || consulta.valor().compareTo(cobrado) == 0;
        return referenciaOk && valorOk;
    }

    /** Pagamentos do Mercado Pago só mudam pelo gateway, nunca pelos botões de simulação. */
    private static void exigirSimulado(Pagamento pagamento) {
        if (GatewayPix.MERCADOPAGO.equals(pagamento.getGateway())) {
            throw new WebApplicationException(
                    "Pagamento Pix real (Mercado Pago): a confirmação ou recusa vem do próprio gateway.",
                    Response.Status.CONFLICT);
        }
    }

    /** Erro do gateway → Problem Details legível (422 recusa de negócio, 502 indisponível). */
    private static WebApplicationException paraHttp(GatewayPixException e) {
        int status = e.isRecusado() ? 422 : (e.getStatusHttp() == 503 ? 503 : 502);
        return new WebApplicationException(e.getMessage(), status);
    }

    /**
     * Cria uma instância de Pagamento com base no tipo do DTO recebido.
     */
    private Pagamento criarPagamentoDoCiclo(PagamentoDTO dto) {
        if (dto instanceof PagamentoPixDTO) {
            return new PagamentoPix();
        } else if (dto instanceof PagamentoBoletoDTO) {
            return new PagamentoBoleto();
        } else if (dto instanceof PagamentoCartaoCreditoDTO) {
            return new PagamentoCartaoCredito();
        } else if (dto instanceof PagamentoCartaoDebitoDTO) {
            return new PagamentoCartaoDebito();
        } else {
            throw new WebApplicationException("Tipo de pagamento desconhecido", Response.Status.BAD_REQUEST);
        }
    }

    /**
     * Preenche os dados específicos de cada tipo de pagamento.
     */
    private void preencherDadosPorTipo(Pagamento pagamento, PagamentoDTO dto) {
        if (pagamento instanceof PagamentoPix pix && dto instanceof PagamentoPixDTO) {
            gerarCobrancaPix(pix);
        } else if (pagamento instanceof PagamentoBoleto boleto && dto instanceof PagamentoBoletoDTO) {
            // BOLETO: gera linha digitável e código de barras
            boleto.setLinhaDigitavel(gerarLinhaDigitavel());
            boleto.setDataVencimento(pagamento.getPedido().dataLimitePagamento().toLocalDate());
        } else if (pagamento instanceof PagamentoCartaoCredito credito && dto instanceof PagamentoCartaoCreditoDTO) {
            // CARTÃO CRÉDITO: salva dados mascarados
            PagamentoCartaoCreditoDTO cartaoDto = (PagamentoCartaoCreditoDTO) dto;
            credito.setBandeira(cartaoDto.getBandeira());
            credito.setParcelas(cartaoDto.getParcelas());
            credito.setNomeTitular(cartaoDto.getNomeTitular());
            // Mascara o número do cartão, salva apenas últimos 4 dígitos
            credito.setUltimosDigitos(mascararNumeroCartao(cartaoDto.getNumeroCartao()));
            // CVV NUNCA é salvo
        } else if (pagamento instanceof PagamentoCartaoDebito debito && dto instanceof PagamentoCartaoDebitoDTO) {
            // CARTÃO DÉBITO: salva dados mascarados
            PagamentoCartaoDebitoDTO cartaoDto = (PagamentoCartaoDebitoDTO) dto;
            debito.setBanco(cartaoDto.getBanco());
            debito.setNomeTitular(cartaoDto.getNomeTitular());
            // Mascara o número do cartão, salva apenas últimos 4 dígitos
            debito.setUltimosDigitos(mascararNumeroCartao(cartaoDto.getNumeroCartao()));
            // CVV NUNCA é salvo
        }
    }

    /**
     * PIX: gateway configurado (simulado = chave fictícia; Mercado Pago = cobrança real com
     * copia-e-cola, QR e expiração). O valor é sempre calculado aqui no servidor.
     */
    private void gerarCobrancaPix(PagamentoPix pix) {
        GatewayPix gateway = gateways.atual();
        if (GatewayPix.SIMULADO.equals(gateway.nome())) {
            pix.setChavePix(gateway.criarCobranca(pix.getPedido(), pix.getValor(), null).idExterno());
            return;
        }
        BigDecimal valor = gateways.valorACobrar(pix.getPedido().getValorTotal());
        GatewayPix.CobrancaPix cobranca;
        try {
            // Idempotência por tentativa: cada nova tentativa gera um Pix novo.
            cobranca = gateway.criarCobranca(pix.getPedido(), valor, UUID.randomUUID().toString());
        } catch (GatewayPixException e) {
            throw paraHttp(e);
        }
        pix.setGateway(gateway.nome());
        pix.setValorCobrado(valor);
        pix.setIdentificadorTransacao(cobranca.idExterno());
        pix.setPixCopiaCola(cobranca.copiaECola());
        pix.setPixQrBase64(cobranca.qrBase64());
        pix.setPixExpiraEm(cobranca.expiraEm());
    }

    /**
     * Gera uma linha digitável fictícia para boleto (47 dígitos).
     */
    private String gerarLinhaDigitavel() {
        Random random = new Random();
        StringBuilder linha = new StringBuilder();
        
        for (int i = 0; i < 47; i++) {
            linha.append(random.nextInt(10));
        }
        
        return linha.toString();
    }

    /**
     * Mascara o número do cartão, retornando apenas os últimos 4 dígitos.
     */
    private String mascararNumeroCartao(String numeroCartao) {
        if (numeroCartao == null || numeroCartao.length() < 4) {
            return numeroCartao;
        }
        return numeroCartao.substring(numeroCartao.length() - 4);
    }
}
