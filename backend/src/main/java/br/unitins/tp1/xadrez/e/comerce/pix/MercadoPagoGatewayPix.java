package br.unitins.tp1.xadrez.e.comerce.pix;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * Pix real pela API de Payments do Mercado Pago (Checkout Transparente).
 *
 * Usa o java.net.http.HttpClient, como o ViaCepClient, em vez do REST Client do Quarkus ou do
 * SDK oficial: são três chamadas simples, o projeto não tem a extensão de REST Client e o SDK
 * traria um cliente HTTP e um modelo próprios. Os testes sobem um servidor HTTP local (JDK).
 *
 * Referências (developers do Mercado Pago, pt-BR):
 * - criar: /developers/pt/reference/payments/_payments/post e .../integration-configuration/integrate-pix
 * - consultar: /developers/pt/reference/payments/_payments_id/get
 * - reembolso: /developers/pt/reference/chargebacks/_payments_id_refunds/post e
 *   .../cancellations-and-refunds/refund-pix (header X-Render-In-Process-Refunds)
 *
 * Nunca registra em log o token, o corpo das respostas (traz dados do pagador) nem e-mail/CPF.
 */
@ApplicationScoped
public class MercadoPagoGatewayPix implements GatewayPix {

    private static final Logger LOG = Logger.getLogger(MercadoPagoGatewayPix.class);
    private static final DateTimeFormatter FORMATO_DATA = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSSXXX");
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    /** O Mercado Pago exige vencimento a pelo menos 30 min da criação: folga para a latência. */
    static final Duration FOLGA_EXPIRACAO = Duration.ofMinutes(1);
    static final Duration MINIMO_EXPIRACAO = Duration.ofMinutes(30);

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "mercadopago.api-url", defaultValue = "https://api.mercadopago.com")
    String apiUrl;

    @ConfigProperty(name = "mercadopago.access-token")
    Optional<String> accessToken;

    @ConfigProperty(name = "app.pix.expiracao", defaultValue = "30m")
    Duration expiracao;

    @ConfigProperty(name = "app.public-url", defaultValue = "http://localhost:4200")
    String publicUrl;

    Clock relogio = Clock.systemUTC();

    HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Override
    public String nome() {
        return MERCADOPAGO;
    }

    public boolean configurado() {
        return accessToken.filter(t -> !t.isBlank()).isPresent();
    }

    @Override
    public CobrancaPix criarCobranca(Pedido pedido, BigDecimal valor, String idempotencia) {
        Duration prazo = expiracao.compareTo(MINIMO_EXPIRACAO) < 0 ? MINIMO_EXPIRACAO : expiracao;
        OffsetDateTime expiraEm = OffsetDateTime.now(relogio.withZone(FUSO))
                .plus(prazo).plus(FOLGA_EXPIRACAO).truncatedTo(ChronoUnit.SECONDS);

        ObjectNode corpo = objectMapper.createObjectNode();
        corpo.put("transaction_amount", valor);
        corpo.put("description", "Pedido #" + pedido.getId() + " — Gambito Store");
        corpo.put("payment_method_id", "pix");
        corpo.put("external_reference", String.valueOf(pedido.getId()));
        corpo.put("date_of_expiration", FORMATO_DATA.format(expiraEm));
        urlNotificacao().ifPresent(url -> corpo.put("notification_url", url));
        corpo.set("payer", pagador(pedido.getUsuario()));

        JsonNode resposta = enviar(requisicao("/v1/payments")
                .header("X-Idempotency-Key", idempotencia)
                .POST(HttpRequest.BodyPublishers.ofString(corpo.toString())), "criar a cobrança Pix");

        JsonNode dados = resposta.path("point_of_interaction").path("transaction_data");
        String id = texto(resposta.path("id"));
        String copiaECola = texto(dados.path("qr_code"));
        if (id == null || copiaECola == null) {
            throw new GatewayPixException("O Mercado Pago não devolveu o código Pix.", false, 502);
        }
        LOG.infof("Pix criado no Mercado Pago: pagamento %s, pedido %d", id, pedido.getId());
        return new CobrancaPix(id, copiaECola, texto(dados.path("qr_code_base64")), expiraEm);
    }

    @Override
    public ConsultaPix consultar(String idExterno) {
        JsonNode resposta = enviar(requisicao("/v1/payments/" + codificar(idExterno)).GET(),
                "consultar o pagamento");
        BigDecimal valor = resposta.path("transaction_amount").isMissingNode() || resposta.path("transaction_amount").isNull()
                ? null : resposta.path("transaction_amount").decimalValue();
        return new ConsultaPix(
                texto(resposta.path("id")) != null ? texto(resposta.path("id")) : idExterno,
                StatusPixGateway.doMercadoPago(texto(resposta.path("status"))),
                texto(resposta.path("status_detail")),
                valor,
                texto(resposta.path("external_reference")));
    }

    /**
     * Reembolso total (corpo sem "amount"). Com X-Render-In-Process-Refunds: true a API devolve
     * 201 com status in_process quando o reembolso fica em contingência, em vez de um 400.
     */
    @Override
    public EstornoPix estornar(String idExterno, String idempotencia) {
        JsonNode resposta = enviar(requisicao("/v1/payments/" + codificar(idExterno) + "/refunds")
                .header("X-Idempotency-Key", idempotencia)
                .header("X-Render-In-Process-Refunds", "true")
                .POST(HttpRequest.BodyPublishers.ofString("{}")), "estornar o pagamento");
        String status = texto(resposta.path("status"));
        LOG.infof("Reembolso no Mercado Pago: pagamento %s, status %s", idExterno, status);
        if ("approved".equals(status)) {
            return new EstornoPix(ResultadoEstorno.APROVADO);
        }
        if ("in_process".equals(status) || "authorized".equals(status)) {
            return new EstornoPix(ResultadoEstorno.EM_PROCESSAMENTO);
        }
        throw new GatewayPixException("O Mercado Pago recusou o estorno (status do reembolso: "
                + (status == null ? "desconhecido" : status) + ").", true, 422);
    }

    /** Só envia notification_url quando a URL pública é https (exigência para receber webhooks). */
    Optional<String> urlNotificacao() {
        if (publicUrl == null || !publicUrl.startsWith("https://")) {
            return Optional.empty();
        }
        String base = publicUrl.endsWith("/") ? publicUrl.substring(0, publicUrl.length() - 1) : publicUrl;
        return Optional.of(base + "/api/webhooks/mercadopago");
    }

    private ObjectNode pagador(Usuario usuario) {
        ObjectNode payer = objectMapper.createObjectNode();
        if (usuario == null) {
            return payer;
        }
        payer.put("email", usuario.getEmail());
        String nome = usuario.getNome() == null ? "" : usuario.getNome().trim();
        if (!nome.isEmpty()) {
            int espaco = nome.indexOf(' ');
            payer.put("first_name", espaco < 0 ? nome : nome.substring(0, espaco));
            if (espaco > 0) {
                payer.put("last_name", nome.substring(espaco + 1).trim());
            }
        }
        // A doc do Pix pede tipo e número do documento do pagador.
        String cpf = usuario.getCpf() == null ? "" : usuario.getCpf().replaceAll("\\D", "");
        if (cpf.length() == 11) {
            ObjectNode identificacao = payer.putObject("identification");
            identificacao.put("type", "CPF");
            identificacao.put("number", cpf);
        }
        return payer;
    }

    private HttpRequest.Builder requisicao(String caminho) {
        String token = accessToken.filter(t -> !t.isBlank())
                .orElseThrow(() -> new GatewayPixException(
                        "Mercado Pago não configurado (MP_ACCESS_TOKEN vazio).", false, 503));
        return HttpRequest.newBuilder(URI.create(apiUrl + caminho))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json");
    }

    private JsonNode enviar(HttpRequest.Builder builder, String acao) {
        HttpResponse<String> resposta;
        try {
            resposta = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
        } catch (IOException e) {
            LOG.warnf("Falha de rede ao %s no Mercado Pago: %s", acao, e.getClass().getSimpleName());
            throw new GatewayPixException("Não foi possível falar com o Mercado Pago agora. Tente novamente.", false, 502);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new GatewayPixException("Operação interrompida ao falar com o Mercado Pago.", false, 502);
        }

        int status = resposta.statusCode();
        JsonNode corpo = ler(resposta.body());
        if (status >= 200 && status < 300) {
            return corpo;
        }
        String detalhe = descreverErro(corpo);
        LOG.warnf("Mercado Pago respondeu %d ao %s: %s", status, acao, detalhe);
        if (status >= 500 || status == 429) {
            throw new GatewayPixException("O Mercado Pago está indisponível no momento. Tente novamente.", false, 502);
        }
        if (status == 401 || status == 403) {
            throw new GatewayPixException("Credencial do Mercado Pago recusada; confira o MP_ACCESS_TOKEN.", false, 502);
        }
        throw new GatewayPixException("O Mercado Pago não aceitou " + acao + ": " + detalhe, true, status);
    }

    /** Resumo legível do erro: "message" e o primeiro "cause" (código e descrição). */
    static String descreverErro(JsonNode corpo) {
        if (corpo == null || corpo.isMissingNode()) {
            return "sem detalhes";
        }
        StringBuilder sb = new StringBuilder();
        String mensagem = texto(corpo.path("message"));
        if (mensagem != null) {
            sb.append(mensagem);
        }
        JsonNode causa = corpo.path("cause").path(0);
        String codigo = texto(causa.path("code"));
        String descricao = texto(causa.path("description"));
        if (descricao != null && !descricao.equals(mensagem)) {
            sb.append(sb.isEmpty() ? "" : " — ").append(descricao);
        }
        if (codigo != null) {
            sb.append(" (código ").append(codigo).append(')');
        }
        return sb.isEmpty() ? "sem detalhes" : sb.toString();
    }

    private JsonNode ler(String corpo) {
        if (corpo == null || corpo.isBlank()) {
            return objectMapper.createObjectNode();
        }
        try {
            return objectMapper.readTree(corpo);
        } catch (IOException e) {
            return objectMapper.createObjectNode();
        }
    }

    private static String texto(JsonNode no) {
        if (no == null || no.isMissingNode() || no.isNull()) {
            return null;
        }
        String valor = no.asText();
        return valor.isBlank() ? null : valor;
    }

    private static String codificar(String valor) {
        return URLEncoder.encode(valor, StandardCharsets.UTF_8);
    }
}
