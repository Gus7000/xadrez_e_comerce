package br.unitins.tp1.xadrez.e.comerce.resource;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.jboss.logging.Logger;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.pix.AssinaturaWebhookMercadoPago;
import br.unitins.tp1.xadrez.e.comerce.pix.GatewayPixException;
import br.unitins.tp1.xadrez.e.comerce.pix.NotificacaoPixService;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * Webhook do Mercado Pago (tópico payment). Público, mas só aceita notificações com x-signature
 * válida; em produção fica em {PUBLIC_URL}/api/webhooks/mercadopago (o Nginx tira o /api).
 * Não registra headers nem corpo em log.
 */
@Path("/webhooks/mercadopago")
@Tag(name = "Webhooks")
@PermitAll
public class WebhookMercadoPagoResource {

    private static final Logger LOG = Logger.getLogger(WebhookMercadoPagoResource.class);

    @Inject
    NotificacaoPixService notificacaoPixService;

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "mercadopago.webhook-secret")
    Optional<String> segredo;

    @ConfigProperty(name = "mercadopago.webhook.tolerancia", defaultValue = "5m")
    Duration tolerancia;

    @POST
    @Consumes(MediaType.WILDCARD)
    public Response receber(
            @HeaderParam("x-signature") String xSignature,
            @HeaderParam("x-request-id") String xRequestId,
            @QueryParam("data.id") String dataIdQuery,
            @QueryParam("type") String tipoQuery,
            String corpo) {

        JsonNode json = ler(corpo);
        // A assinatura usa o data.id da URL; sem ele, o do corpo.
        String dataId = dataIdQuery != null ? dataIdQuery : texto(json.path("data").path("id"));

        AssinaturaWebhookMercadoPago.Resultado assinatura = AssinaturaWebhookMercadoPago.validar(
                xSignature, xRequestId, dataId, segredo.orElse(null), Instant.now(), tolerancia);
        if (assinatura != AssinaturaWebhookMercadoPago.Resultado.VALIDA) {
            LOG.warnf("Webhook do Mercado Pago recusado: assinatura %s", assinatura);
            return Response.status(Response.Status.UNAUTHORIZED).build();
        }

        String tipo = tipoQuery != null ? tipoQuery : texto(json.path("type"));
        if (tipo != null && !"payment".equals(tipo)) {
            return Response.ok().build();
        }

        try {
            notificacaoPixService.processarNotificacao(dataId);
        } catch (GatewayPixException e) {
            // Erro ao consultar: 5xx faz o Mercado Pago reenviar; a reconciliação também cobre.
            LOG.warnf("Webhook do Mercado Pago: consulta falhou (%s)", e.getMessage());
            return Response.status(Response.Status.SERVICE_UNAVAILABLE).build();
        }
        return Response.ok().build();
    }

    private JsonNode ler(String corpo) {
        try {
            return corpo == null || corpo.isBlank() ? objectMapper.createObjectNode() : objectMapper.readTree(corpo);
        } catch (Exception e) {
            return objectMapper.createObjectNode();
        }
    }

    private static String texto(JsonNode no) {
        return no == null || no.isMissingNode() || no.isNull() || no.asText().isBlank() ? null : no.asText();
    }
}
