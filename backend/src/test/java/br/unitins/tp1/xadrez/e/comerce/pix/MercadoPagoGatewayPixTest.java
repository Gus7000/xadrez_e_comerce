package br.unitins.tp1.xadrez.e.comerce.pix;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;

/**
 * O "Mercado Pago" aqui é um servidor HTTP local (JDK): nenhum teste chama a API real.
 * Os corpos de resposta seguem os exemplos da documentação (integrate-pix, refunds).
 */
class MercadoPagoGatewayPixTest {

    record Chamada(String metodo, String caminho, String corpo, String autorizacao, String idempotencia,
            String inProcess) {
    }

    private HttpServer servidor;
    private final List<Chamada> chamadas = new CopyOnWriteArrayList<>();
    private volatile int statusResposta = 200;
    private volatile String corpoResposta = "{}";
    private MercadoPagoGatewayPix gateway;
    private final ObjectMapper mapper = new ObjectMapper();

    @BeforeEach
    void subir() throws IOException {
        servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        servidor.createContext("/", this::responder);
        servidor.start();

        gateway = new MercadoPagoGatewayPix();
        gateway.objectMapper = mapper;
        gateway.apiUrl = "http://127.0.0.1:" + servidor.getAddress().getPort();
        gateway.accessToken = Optional.of("TEST-token-falso");
        gateway.expiracao = Duration.ofMinutes(30);
        gateway.publicUrl = "https://loja.exemplo.ts.net";
        gateway.relogio = Clock.fixed(Instant.parse("2026-12-13T15:00:00Z"), ZoneOffset.UTC);
    }

    @AfterEach
    void descer() {
        servidor.stop(0);
    }

    private void responder(HttpExchange troca) throws IOException {
        String corpo = new String(troca.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        chamadas.add(new Chamada(troca.getRequestMethod(), troca.getRequestURI().getPath(), corpo,
                troca.getRequestHeaders().getFirst("Authorization"),
                troca.getRequestHeaders().getFirst("X-Idempotency-Key"),
                troca.getRequestHeaders().getFirst("X-Render-In-Process-Refunds")));
        byte[] bytes = corpoResposta.getBytes(StandardCharsets.UTF_8);
        troca.getResponseHeaders().add("Content-Type", "application/json");
        troca.sendResponseHeaders(statusResposta, bytes.length);
        try (OutputStream os = troca.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static Pedido pedido() {
        Usuario usuario = new Usuario();
        usuario.setEmail("cliente@exemplo.com");
        usuario.setNome("Maria Clara Souza");
        usuario.setCpf("123.456.789-09");
        Pedido pedido = new Pedido();
        pedido.setId(42L);
        pedido.setUsuario(usuario);
        pedido.setValorTotal(new BigDecimal("350.00"));
        return pedido;
    }

    @Test
    void criaCobrancaPixComOsCamposDaApiDePayments() throws Exception {
        statusResposta = 201;
        corpoResposta = """
                {"id": 1234567890, "status": "pending", "status_detail": "pending_waiting_transfer",
                 "point_of_interaction": {"type": "PIX", "transaction_data": {
                   "qr_code": "00020126580014br.gov.bcb.pix0136copiaecola", "qr_code_base64": "iVBORw0KGgo="}}}
                """;

        GatewayPix.CobrancaPix cobranca = gateway.criarCobranca(pedido(), new BigDecimal("1.00"), "chave-1");

        assertEquals("1234567890", cobranca.idExterno());
        assertEquals("00020126580014br.gov.bcb.pix0136copiaecola", cobranca.copiaECola());
        assertEquals("iVBORw0KGgo=", cobranca.qrBase64());
        // 30 min + 1 min de folga a partir do relógio fixo, no fuso de Brasília.
        assertEquals(OffsetDateTime.parse("2026-12-13T12:31:00-03:00"), cobranca.expiraEm());

        Chamada chamada = chamadas.get(0);
        assertEquals("POST", chamada.metodo());
        assertEquals("/v1/payments", chamada.caminho());
        assertEquals("Bearer TEST-token-falso", chamada.autorizacao());
        assertEquals("chave-1", chamada.idempotencia());
        JsonNode corpo = mapper.readTree(chamada.corpo());
        assertEquals(0, new BigDecimal("1.00").compareTo(corpo.get("transaction_amount").decimalValue()));
        assertEquals("pix", corpo.get("payment_method_id").asText());
        assertEquals("Pedido #42 — Gambito Store", corpo.get("description").asText());
        assertEquals("42", corpo.get("external_reference").asText());
        assertEquals("2026-12-13T12:31:00.000-03:00", corpo.get("date_of_expiration").asText());
        assertEquals("https://loja.exemplo.ts.net/api/webhooks/mercadopago", corpo.get("notification_url").asText());
        assertEquals("cliente@exemplo.com", corpo.at("/payer/email").asText());
        assertEquals("Maria", corpo.at("/payer/first_name").asText());
        assertEquals("Clara Souza", corpo.at("/payer/last_name").asText());
        assertEquals("CPF", corpo.at("/payer/identification/type").asText());
        assertEquals("12345678909", corpo.at("/payer/identification/number").asText());
    }

    @Test
    void naoEnviaNotificationUrlSemHttps() throws Exception {
        gateway.publicUrl = "http://localhost:4200";
        statusResposta = 201;
        corpoResposta = "{\"id\": 1, \"point_of_interaction\": {\"transaction_data\": {\"qr_code\": \"x\"}}}";

        gateway.criarCobranca(pedido(), BigDecimal.TEN, "k");

        assertFalse(mapper.readTree(chamadas.get(0).corpo()).has("notification_url"));
    }

    @Test
    void consultaMapeiaStatus() {
        corpoResposta = "{\"id\": 77, \"status\": \"approved\", \"status_detail\": \"accredited\","
                + " \"transaction_amount\": 1.00, \"external_reference\": \"42\"}";

        GatewayPix.ConsultaPix consulta = gateway.consultar("77");

        assertEquals(StatusPixGateway.APROVADO, consulta.status());
        assertEquals(0, BigDecimal.ONE.compareTo(consulta.valor()));
        assertEquals("42", consulta.referenciaExterna());
        assertEquals("/v1/payments/77", chamadas.get(0).caminho());
        assertEquals("GET", chamadas.get(0).metodo());
    }

    @Test
    void mapeamentoDeStatusDoMercadoPago() {
        assertEquals(StatusPixGateway.APROVADO, StatusPixGateway.doMercadoPago("approved"));
        assertEquals(StatusPixGateway.PENDENTE, StatusPixGateway.doMercadoPago("pending"));
        assertEquals(StatusPixGateway.PENDENTE, StatusPixGateway.doMercadoPago("in_process"));
        assertEquals(StatusPixGateway.RECUSADO, StatusPixGateway.doMercadoPago("rejected"));
        assertEquals(StatusPixGateway.CANCELADO, StatusPixGateway.doMercadoPago("cancelled"));
        assertEquals(StatusPixGateway.ESTORNADO, StatusPixGateway.doMercadoPago("refunded"));
        assertEquals(StatusPixGateway.ESTORNADO, StatusPixGateway.doMercadoPago("charged_back"));
        assertEquals(StatusPixGateway.DESCONHECIDO, StatusPixGateway.doMercadoPago("algo_novo"));
        assertEquals(StatusPixGateway.DESCONHECIDO, StatusPixGateway.doMercadoPago(null));
    }

    @Test
    void estornoAprovadoUsaReembolsoTotalComHeaders() throws Exception {
        statusResposta = 201;
        corpoResposta = "{\"id\": 9, \"payment_id\": 77, \"status\": \"approved\"}";

        GatewayPix.EstornoPix estorno = gateway.estornar("77", "estorno-1");

        assertEquals(GatewayPix.ResultadoEstorno.APROVADO, estorno.resultado());
        Chamada chamada = chamadas.get(0);
        assertEquals("/v1/payments/77/refunds", chamada.caminho());
        assertEquals("estorno-1", chamada.idempotencia());
        assertEquals("true", chamada.inProcess());
        assertFalse(mapper.readTree(chamada.corpo()).has("amount"));
    }

    @Test
    void estornoEmProcessamento() {
        statusResposta = 201;
        corpoResposta = "{\"id\": 9, \"status\": \"in_process\"}";

        assertEquals(GatewayPix.ResultadoEstorno.EM_PROCESSAMENTO, gateway.estornar("77", "k").resultado());
    }

    @Test
    void estornoRecusadoViraMensagemLegivel() {
        statusResposta = 400;
        corpoResposta = "{\"message\": \"Invalid payment status to refund\", \"error\": \"bad_request\","
                + " \"status\": 400, \"cause\": [{\"code\": 4293, \"description\": \"Invalid payment status to refund\"}]}";

        GatewayPixException erro = assertThrows(GatewayPixException.class, () -> gateway.estornar("77", "k"));

        assertTrue(erro.isRecusado());
        assertTrue(erro.getMessage().contains("Invalid payment status to refund"), erro.getMessage());
        assertTrue(erro.getMessage().contains("4293"), erro.getMessage());
        assertFalse(erro.getMessage().contains("TEST-token-falso"));
    }

    @Test
    void indisponibilidadeNaoERecusa() {
        statusResposta = 503;
        GatewayPixException erro = assertThrows(GatewayPixException.class, () -> gateway.consultar("77"));
        assertFalse(erro.isRecusado());
    }

    @Test
    void semTokenNaoChamaAApi() {
        gateway.accessToken = Optional.empty();
        assertFalse(gateway.configurado());
        assertThrows(GatewayPixException.class, () -> gateway.consultar("77"));
        assertTrue(chamadas.isEmpty());
        assertNotNull(gateway);
    }

    @Test
    void valorDemoSubstituiOTotal() {
        BigDecimal total = new BigDecimal("350.00");
        assertEquals(new BigDecimal("1.00"), GatewaysPix.calcularValor(total, Optional.of(new BigDecimal("1"))));
        assertEquals(new BigDecimal("350.00"), GatewaysPix.calcularValor(total, Optional.empty()));
    }
}
