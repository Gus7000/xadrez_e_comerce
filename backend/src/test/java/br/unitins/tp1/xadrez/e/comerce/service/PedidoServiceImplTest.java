package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.mock;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.PedidoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Cidade;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
import br.unitins.tp1.xadrez.e.comerce.model.Estado;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.WebApplicationException;

@QuarkusTest
class PedidoServiceImplTest {

    @Inject
    PedidoService pedidoService;

    @InjectMock
    PedidoRepository pedidoRepository;

    @InjectMock
    PedidoItemRepository pedidoItemRepository;

    @InjectMock
    UsuarioRepository usuarioRepository;

    @InjectMock
    JogoXadrezRepository jogoXadrezRepository;

    @InjectMock
    CupomDescontoRepository cupomRepository;

    // O endereço passou a ser obrigatório no pedido real; o estoque tem testes próprios
    // com banco (CheckoutResourceTest), aqui ele só é isolado.
    @InjectMock
    EnderecoRepository enderecoRepository;

    @InjectMock
    EstoqueService estoqueService;

    @InjectMock
    PedidoEmailOutboxService pedidoEmailOutboxService;

    private static final Long ENDERECO_ID = 10L;

    @BeforeEach
    void enderecoDoCliente() {
        when(enderecoRepository.findById(ENDERECO_ID)).thenAnswer(inv -> enderecoDe(usuarioDono));
    }

    // Dono do endereço 10 em cada teste (1 por padrão; o teste do "outro usuário" troca para 2).
    private Long usuarioDono = 1L;

    private static Endereco enderecoDe(Long usuarioId) {
        Usuario dono = new Usuario();
        dono.setId(usuarioId);
        Estado estado = new Estado();
        estado.setUf("TO");
        estado.setNome("Tocantins");
        Cidade cidade = new Cidade();
        cidade.setNome("Palmas");
        cidade.setEstado(estado);
        Endereco endereco = new Endereco();
        endereco.setId(ENDERECO_ID);
        endereco.setUsuario(dono);
        endereco.setRua("Rua 1");
        endereco.setNumero("10");
        endereco.setBairro("Centro");
        endereco.setCep("77000000");
        endereco.setCidade(cidade);
        return endereco;
    }

    @Test
    void shouldRejectPedidoWhenCadastroIsIncomplete() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("cliente@mail.com");
        usuario.setKeycloakId("kc-cliente-1");
        usuario.setCadastroCompleto(false);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
            List.of(new PedidoItemRequestDTO(1L, 1)),
                null,
                null);

        WebApplicationException exception = assertThrows(WebApplicationException.class, () -> pedidoService.create(dto));

        assertEquals(412, exception.getResponse().getStatus());
    }

    @Test
    void shouldCreatePedidoWhenCadastroIsComplete() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("cliente@mail.com");
        usuario.setKeycloakId("kc-cliente-1");
        usuario.setCadastroCompleto(true);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenAnswer(invocation -> {
            br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez jogo = new br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez();
            jogo.setId(1L);
            jogo.setNome("Jogo Teste");
            jogo.setPreco(10.0);
            return jogo;
        });

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
            List.of(new PedidoItemRequestDTO(1L, 2)),
                ENDERECO_ID,
                null);

        Pedido pedido = pedidoService.create(dto);

        assertEquals(1L, pedido.getUsuario().getId());
        assertEquals(PedidoStatus.AGUARDANDO_PAGAMENTO, pedido.getStatus());
        assertEquals(new BigDecimal("20.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("41.00"), pedido.getValorTotal());
    }

    @Test
    void checkoutGuardaORetratoDoConjuntoEmCadaItem() {
        when(usuarioRepository.findById(1L)).thenReturn(buildUsuarioCompleto());

        // 1: principal ativa das adicionais (ganha da do tabuleiro).
        JogoXadrez comAdicional = jogoComImagens(1L, "Conjunto A",
                List.of(imagem(10L, 1, false, true), imagem(11L, 2, true, true)), List.of(imagem(20L, 1, true, true)));
        // 2: adicional principal desativada -> cai na principal ativa do tabuleiro.
        JogoXadrez soTabuleiro = jogoComImagens(2L, "Conjunto B",
                List.of(imagem(12L, 1, true, false)), List.of(imagem(21L, 1, true, true)));
        // 3: sem nenhuma -> null.
        JogoXadrez semImagem = jogoComImagens(3L, "Conjunto C", List.of(), List.of());
        when(jogoXadrezRepository.findById(1L)).thenReturn(comAdicional);
        when(jogoXadrezRepository.findById(2L)).thenReturn(soTabuleiro);
        when(jogoXadrezRepository.findById(3L)).thenReturn(semImagem);

        Pedido pedido = pedidoService.create(new PedidoRequestDTO(1L, List.of(
                new PedidoItemRequestDTO(1L, 1), new PedidoItemRequestDTO(2L, 1), new PedidoItemRequestDTO(3L, 1)),
                ENDERECO_ID, null));

        List<PedidoItem> itens = pedido.getItems();
        assertEquals(11L, itens.get(0).getImagem().getId());
        assertEquals(21L, itens.get(1).getImagem().getId());
        assertEquals(null, itens.get(2).getImagem());
        assertEquals(List.of("Conjunto A", "Conjunto B", "Conjunto C"),
                itens.stream().map(PedidoItem::getJogoNome).toList());

        // Mudanças posteriores no conjunto não alteram o pedido.
        comAdicional.setNome("Conjunto A renomeado");
        comAdicional.getImagensAdicionais().clear();
        PedidoItemResponseDTO dto = PedidoMapper.toItemResponseDTO(itens.get(0));
        assertEquals("Conjunto A", dto.jogoNome());
        assertEquals("/imagens/11", dto.imagemUrl());
        assertEquals(null, PedidoMapper.toItemResponseDTO(itens.get(2)).imagemUrl());
    }

    @Test
    void itemAntigoSemRetratoUsaONomeAtualDoConjunto() {
        PedidoItem antigo = new PedidoItem();
        antigo.setJogo(buildJogo(10.0));
        antigo.getJogo().setNome("Nome atual");
        antigo.setQuantidade(1);
        antigo.setPrecoUnitario(BigDecimal.TEN);

        PedidoItemResponseDTO dto = PedidoMapper.toItemResponseDTO(antigo);

        assertEquals("Nome atual", dto.jogoNome());
        assertEquals(null, dto.imagemUrl());
    }

    private static JogoXadrez jogoComImagens(Long id, String nome, List<Imagem> adicionais, List<Imagem> doTabuleiro) {
        JogoXadrez jogo = new JogoXadrez();
        jogo.setId(id);
        jogo.setNome(nome);
        jogo.setPreco(10.0);
        jogo.setImagensAdicionais(new java.util.ArrayList<>(adicionais));
        Tabuleiro tabuleiro = new Tabuleiro();
        tabuleiro.setImagens(new java.util.ArrayList<>(doTabuleiro));
        jogo.setTabuleiro(tabuleiro);
        return jogo;
    }

    private static Imagem imagem(Long id, int ordem, boolean principal, boolean ativa) {
        Imagem imagem = new Imagem();
        imagem.setId(id);
        imagem.setOrdem(ordem);
        imagem.setPrincipal(principal);
        imagem.setAtiva(ativa);
        return imagem;
    }

    @Test
    void shouldApplyFixedCouponDiscount() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(25));
        cupom.setCodigo("CUPOM_FIXO");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);
        
        // Mocka o PanacheQuery para o find por código
        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                ENDERECO_ID,
                "CUPOM_FIXO");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("100.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("25.00"), pedido.getDesconto());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("100.00"), pedido.getValorTotal());
    }

    @Test
    void shouldBlockCouponReuseForSameUserWhenPorUsuarioIsTrue() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(25));
        cupom.setCodigo("CUPOM_POR_USUARIO");
        cupom.setPorUsuario(true);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);

        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);
        when(pedidoRepository.countByUsuarioAndCupom(usuario, cupom)).thenReturn(1L);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                ENDERECO_ID,
                "CUPOM_POR_USUARIO");

        BadRequestException exception = assertThrows(BadRequestException.class, () -> pedidoService.create(dto));
        assertEquals("Você já utilizou este cupom", exception.getMessage());
    }

    @Test
    void shouldAllowCouponUseForDifferentUserWhenPorUsuarioIsTrue() {
        Usuario outroUsuario = new Usuario();
        outroUsuario.setId(2L);
        outroUsuario.setEmail("outro@mail.com");
        outroUsuario.setKeycloakId("kc-cliente-2");
        outroUsuario.setCadastroCompleto(true);

        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FIXO, BigDecimal.valueOf(25));
        cupom.setCodigo("CUPOM_POR_USUARIO");
        cupom.setPorUsuario(true);

        when(usuarioRepository.findById(2L)).thenReturn(outroUsuario);
        usuarioDono = 2L;
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);

        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);
        when(pedidoRepository.countByUsuarioAndCupom(outroUsuario, cupom)).thenReturn(0L);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                2L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                ENDERECO_ID,
                "CUPOM_POR_USUARIO");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("100.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("25.00"), pedido.getDesconto());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("100.00"), pedido.getValorTotal());
    }

    @Test
    void shouldApplyPercentualCouponDiscount() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.PERCENTUAL, BigDecimal.valueOf(10));
        cupom.setCodigo("CUPOM_PERCENT");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);
        
        // Mocka o PanacheQuery
        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 2)),
                ENDERECO_ID,
                "CUPOM_PERCENT");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("200.00"), pedido.getSubtotal());
        assertEquals(new BigDecimal("20.00"), pedido.getDesconto());
        assertEquals(new BigDecimal("20.00"), pedido.getFrete());
        assertEquals(new BigDecimal("210.00"), pedido.getValorTotal());
    }

    @Test
    void shouldApplyFreeShippingCoupon() {
        Usuario usuario = buildUsuarioCompleto();
        JogoXadrez jogo = buildJogo(100.0);
        CupomDesconto cupom = buildCupom(TipoCupomDesconto.FRETEGRATIS, BigDecimal.ZERO);
        cupom.setCodigo("CUPOM_FRETE");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(jogoXadrezRepository.findById(1L)).thenReturn(jogo);
        
        // Mocka o PanacheQuery
        @SuppressWarnings("unchecked")
        PanacheQuery<CupomDesconto> query = mock(PanacheQuery.class);
        when(cupomRepository.find(anyString(), any(Object[].class))).thenReturn(query);
        when(query.firstResult()).thenReturn(cupom);

        PedidoRequestDTO dto = new PedidoRequestDTO(
                1L,
                List.of(new PedidoItemRequestDTO(1L, 1)),
                ENDERECO_ID,
                "CUPOM_FRETE");

        Pedido pedido = pedidoService.create(dto);

        assertEquals(new BigDecimal("100.00"), pedido.getSubtotal());
        assertEquals(BigDecimal.ZERO.setScale(2), pedido.getDesconto());
        assertEquals(BigDecimal.ZERO.setScale(2), pedido.getFrete());
        assertEquals(new BigDecimal("105.00"), pedido.getValorTotal());
    }

    @Test
    void shouldSimulateShippingForPaidOrder() {
        Pedido pedido = new Pedido();
        pedido.setId(1L);
        pedido.setStatus(PedidoStatus.PAGO);
        when(pedidoRepository.findById(1L)).thenReturn(pedido);

        pedidoService.simularEnvio(1L);

        assertEquals(PedidoStatus.ENVIADO_PARA_ENTREGA, pedido.getStatus());
    }

    @Test
    void shouldSimulateDeliveryForShippedOrder() {
        Pedido pedido = new Pedido();
        pedido.setId(1L);
        pedido.setStatus(PedidoStatus.ENVIADO_PARA_ENTREGA);
        when(pedidoRepository.findById(1L)).thenReturn(pedido);

        pedidoService.simularEntrega(1L);

        assertEquals(PedidoStatus.ENTREGUE, pedido.getStatus());
    }

    @Test
    void shouldRejectShippingOrderThatIsNotPaid() {
        Pedido pedido = new Pedido();
        pedido.setId(1L);
        pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        when(pedidoRepository.findById(1L)).thenReturn(pedido);

        WebApplicationException exception = assertThrows(
                WebApplicationException.class,
                () -> pedidoService.simularEnvio(1L));

        assertEquals(400, exception.getResponse().getStatus());
        assertEquals("Somente pedidos pagos podem ser enviados", exception.getMessage());
    }

    private Usuario buildUsuarioCompleto() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("cliente@mail.com");
        usuario.setKeycloakId("kc-cliente-1");
        usuario.setCadastroCompleto(true);
        return usuario;
    }

    private JogoXadrez buildJogo(double preco) {
        JogoXadrez jogo = new JogoXadrez();
        jogo.setId(1L);
        jogo.setNome("Jogo Teste");
        jogo.setPreco(preco);
        jogo.setCustoProducao(BigDecimal.valueOf(preco / 2));
        return jogo;
    }

    private CupomDesconto buildCupom(TipoCupomDesconto tipo, BigDecimal valor) {
        CupomDesconto cupom = new CupomDesconto();
        cupom.setId(1L);
        cupom.setCodigo("CUPOM-TESTE");
        cupom.setTipo(tipo);
        cupom.setAtivo(true);
        cupom.setValor(valor);
        cupom.setPorUsuario(false);
        cupom.setUsoMaximo(100);
        cupom.setUsosRealizados(0);
        return cupom;
    }
}
