package br.unitins.tp1.xadrez.e.comerce.pix;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO;
import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoPix;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPix.ConsultaPix;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPix.EstornoPix;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPix.ResultadoEstorno;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoEmailOutboxRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.ws.rs.WebApplicationException;

/**
 * Pix do Mercado Pago com o gateway mockado (nenhuma chamada real): webhook assinado,
 * idempotência, reconciliação e estorno.
 */
@QuarkusTest
class PixMercadoPagoFluxoTest {

    private static final String SEGREDO = "segredo-somente-teste";

    @InjectMock
    MercadoPagoGatewayPix mercadoPago;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    NotificacaoPixService notificacaoPixService;

    @Inject
    PagamentoRepository pagamentoRepository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    PedidoEmailOutboxRepository outboxRepository;

    private Long pedidoId;
    private Long pagamentoId;
    private String idMp;

    @BeforeEach
    void setUp() {
        reset(mercadoPago);
        idMp = String.valueOf(Math.abs(UUID.randomUUID().getMostSignificantBits()));
        QuarkusTransaction.requiringNew().run(() -> {
            Usuario usuario = new Usuario();
            usuario.setEmail("pix." + UUID.randomUUID() + "@test.com");
            usuario.setNome("Cliente Pix");
            usuario.setCadastroCompleto(true);
            usuarioRepository.persist(usuario);

            Pedido pedido = new Pedido();
            pedido.setUsuario(usuario);
            pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
            pedido.setSubtotal(new BigDecimal("100.00"));
            pedido.setDesconto(BigDecimal.ZERO);
            pedido.setFrete(BigDecimal.ZERO);
            pedido.setTaxas(BigDecimal.ZERO);
            pedido.setValorTotal(new BigDecimal("100.00"));
            pedidoRepository.persist(pedido);

            PagamentoPix pix = new PagamentoPix();
            pix.setPedido(pedido);
            pix.setGateway(GatewayPix.MERCADOPAGO);
            pix.setStatus(PagamentoStatus.PENDENTE);
            pix.setValor(new BigDecimal("100.00"));
            pix.setValorCobrado(new BigDecimal("1.00"));
            pix.setIdentificadorTransacao(idMp);
            pix.setPixCopiaCola("000201...copiaecola");
            pix.setPixExpiraEm(OffsetDateTime.now().plusMinutes(30));
            pagamentoRepository.persist(pix);

            pedidoId = pedido.getId();
            pagamentoId = pix.getId();
        });
    }

    private ConsultaPix consulta(StatusPixGateway status, String valor) {
        return new ConsultaPix(idMp, status, null, new BigDecimal(valor), String.valueOf(pedidoId));
    }

    private PagamentoStatus statusPagamento() {
        return QuarkusTransaction.requiringNew().call(() -> pagamentoRepository.findById(pagamentoId).getStatus());
    }

    private PedidoStatus statusPedido() {
        return QuarkusTransaction.requiringNew().call(() -> pedidoRepository.findById(pedidoId).getStatus());
    }

    private long emails(EventoPedidoEmailTipo tipo) {
        return QuarkusTransaction.requiringNew().call(() -> outboxRepository
                .count("pedidoId = ?1 and tipoEvento = ?2", pedidoId, tipo));
    }

    private void aprovarPedido() {
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.APROVADO, "1.00"));
        notificacaoPixService.processarNotificacao(idMp);
        assertEquals(PedidoStatus.PAGO, statusPedido());
    }

    @Test
    void notificacaoAprovadaConfirmaUmaVezSo() {
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.APROVADO, "1.00"));

        assertEquals(NotificacaoPixService.Resultado.ATUALIZADO, notificacaoPixService.processarNotificacao(idMp));
        assertEquals(NotificacaoPixService.Resultado.SEM_MUDANCA, notificacaoPixService.processarNotificacao(idMp));

        assertEquals(PagamentoStatus.AUTORIZADO, statusPagamento());
        assertEquals(PedidoStatus.PAGO, statusPedido());
        assertEquals(1, emails(EventoPedidoEmailTipo.PAGAMENTO_APROVADO));
    }

    @Test
    void valorDiferenteDoCobradoNaoConfirma() {
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.APROVADO, "0.50"));

        notificacaoPixService.processarNotificacao(idMp);

        assertEquals(PagamentoStatus.PENDENTE, statusPagamento());
        assertEquals(PedidoStatus.AGUARDANDO_PAGAMENTO, statusPedido());
    }

    @Test
    void idDesconhecidoEIgnoradoSemChamarAApi() {
        assertEquals(NotificacaoPixService.Resultado.IGNORADA, notificacaoPixService.processarNotificacao("999"));
        verify(mercadoPago, never()).consultar(anyString());
    }

    @Test
    void recusadoPermiteNovaTentativaEEnviaEmail() {
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.RECUSADO, "1.00"));

        notificacaoPixService.processarNotificacao(idMp);
        notificacaoPixService.processarNotificacao(idMp);

        assertEquals(PagamentoStatus.RECUSADO, statusPagamento());
        assertEquals(PedidoStatus.AGUARDANDO_PAGAMENTO, statusPedido());
        assertEquals(1, emails(EventoPedidoEmailTipo.PAGAMENTO_RECUSADO));
    }

    @Test
    void canceladoPeloGatewayNaoEnviaEmailDeRecusa() {
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.CANCELADO, "1.00"));

        notificacaoPixService.processarNotificacao(idMp);

        assertEquals(PagamentoStatus.RECUSADO, statusPagamento());
        assertEquals(0, emails(EventoPedidoEmailTipo.PAGAMENTO_RECUSADO));
    }

    @Test
    void reconciliacaoAplicaPixAprovado() {
        when(mercadoPago.consultar(anyString())).thenAnswer(inv -> new ConsultaPix(inv.getArgument(0),
                StatusPixGateway.PENDENTE, null, null, null));
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.APROVADO, "1.00"));

        int atualizados = notificacaoPixService.reconciliar(OffsetDateTime.now());

        assertEquals(1, atualizados);
        assertEquals(PedidoStatus.PAGO, statusPedido());
        verify(mercadoPago, times(1)).consultar(idMp);
    }

    @Test
    void simulacaoDoAdminNaoValeParaPixReal() {
        WebApplicationException erro = assertThrows(WebApplicationException.class,
                () -> pagamentoService.simularConfirmacao(pedidoId));
        assertEquals(409, erro.getResponse().getStatus());
    }

    @Test
    void estornoAprovadoPeloGatewayMarcaEstornado() {
        aprovarPedido();
        when(mercadoPago.estornar(anyString(), anyString())).thenReturn(new EstornoPix(ResultadoEstorno.APROVADO));

        assertEquals(ResultadoEstorno.APROVADO, pagamentoService.simularEstorno(pedidoId));

        assertEquals(PagamentoStatus.ESTORNADO, statusPagamento());
        assertEquals(PedidoStatus.ESTORNADO, statusPedido());
        verify(mercadoPago).estornar(anyString(), anyString());
    }

    @Test
    void estornoRecusadoDevolveErroLegivelENaoMudaNada() {
        aprovarPedido();
        when(mercadoPago.estornar(anyString(), anyString())).thenThrow(new GatewayPixException(
                "O Mercado Pago não aceitou estornar o pagamento: saldo insuficiente", true, 400));

        WebApplicationException erro = assertThrows(WebApplicationException.class,
                () -> pagamentoService.simularEstorno(pedidoId));

        assertEquals(422, erro.getResponse().getStatus());
        assertEquals("O Mercado Pago não aceitou estornar o pagamento: saldo insuficiente", erro.getMessage());
        assertEquals(PagamentoStatus.AUTORIZADO, statusPagamento());
        assertEquals(PedidoStatus.PAGO, statusPedido());
    }

    @Test
    void estornoEmProcessamentoSoMarcaEstornadoPeloWebhook() {
        aprovarPedido();
        when(mercadoPago.estornar(anyString(), anyString()))
                .thenReturn(new EstornoPix(ResultadoEstorno.EM_PROCESSAMENTO));

        assertEquals(ResultadoEstorno.EM_PROCESSAMENTO, pagamentoService.simularEstorno(pedidoId));
        assertEquals(PagamentoStatus.AUTORIZADO, statusPagamento());

        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.ESTORNADO, "1.00"));
        notificacaoPixService.processarNotificacao(idMp);
        assertEquals(PagamentoStatus.ESTORNADO, statusPagamento());
        assertEquals(PedidoStatus.ESTORNADO, statusPedido());
    }

    @Test
    void pixVencidoPodeSerSubstituidoPorNovo() {
        QuarkusTransaction.requiringNew().run(() -> {
            PagamentoPix pix = (PagamentoPix) pagamentoRepository.findById(pagamentoId);
            pix.setPixExpiraEm(OffsetDateTime.now().minusMinutes(1));
        });
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.PENDENTE, "1.00"));

        // Gateway configurado nos testes = simulado: o novo Pix sai do simulado.
        Pagamento novo = pagamentoService.processarPagamento(pedidoId, new PagamentoPixDTO());

        assertEquals(PagamentoStatus.PENDENTE, novo.getStatus());
        assertEquals(GatewayPix.SIMULADO, novo.getGateway());
    }

    // ---------- Webhook HTTP ----------

    private String assinatura(String dataId, String requestId, long ts) {
        String v1 = AssinaturaWebhookMercadoPago.hmacSha256Hex(SEGREDO,
                AssinaturaWebhookMercadoPago.manifesto(dataId, requestId, String.valueOf(ts)));
        return "ts=" + ts + ",v1=" + v1;
    }

    @Test
    void webhookComAssinaturaValidaConfirmaPedido() {
        when(mercadoPago.consultar(idMp)).thenReturn(consulta(StatusPixGateway.APROVADO, "1.00"));
        long ts = Instant.now().getEpochSecond();

        given()
                .header("x-signature", assinatura(idMp, "req-1", ts))
                .header("x-request-id", "req-1")
                .queryParam("data.id", idMp)
                .queryParam("type", "payment")
                .contentType("application/json")
                .body("{\"type\":\"payment\",\"action\":\"payment.updated\",\"data\":{\"id\":\"" + idMp + "\"}}")
                .when().post("/webhooks/mercadopago")
                .then().statusCode(200);

        assertEquals(PedidoStatus.PAGO, statusPedido());
    }

    @Test
    void webhookComAssinaturaInvalidaRecebe401ENaoConsulta() {
        long ts = Instant.now().getEpochSecond();

        given()
                .header("x-signature", "ts=" + ts + ",v1=" + "0".repeat(64))
                .header("x-request-id", "req-1")
                .queryParam("data.id", idMp)
                .contentType("application/json")
                .body("{\"type\":\"payment\",\"data\":{\"id\":\"" + idMp + "\"}}")
                .when().post("/webhooks/mercadopago")
                .then().statusCode(401);

        verify(mercadoPago, never()).consultar(anyString());
        assertEquals(PedidoStatus.AGUARDANDO_PAGAMENTO, statusPedido());
    }

    @Test
    void webhookComTsAntigoRecebe401() {
        long ts = Instant.now().minusSeconds(3600).getEpochSecond();

        given()
                .header("x-signature", assinatura(idMp, "req-1", ts))
                .header("x-request-id", "req-1")
                .queryParam("data.id", idMp)
                .contentType("application/json")
                .body("{}")
                .when().post("/webhooks/mercadopago")
                .then().statusCode(401);
    }
}
