package br.unitins.tp1.xadrez.e.comerce.pix;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.pix.AssinaturaWebhookMercadoPago.Resultado;

class AssinaturaWebhookMercadoPagoTest {

    private static final String SEGREDO = "segredo-de-teste";
    private static final Duration TOLERANCIA = Duration.ofMinutes(5);
    private static final Instant AGORA = Instant.ofEpochSecond(1_704_908_010L);

    private static String header(String dataId, String requestId, String ts) {
        String v1 = AssinaturaWebhookMercadoPago.hmacSha256Hex(SEGREDO,
                AssinaturaWebhookMercadoPago.manifesto(dataId, requestId, ts));
        return "ts=" + ts + ",v1=" + v1;
    }

    @Test
    void manifestoSegueOTemplateEOmiteAusentes() {
        assertEquals("id:123;request-id:abc;ts:10;", AssinaturaWebhookMercadoPago.manifesto("123", "abc", "10"));
        assertEquals("id:123;ts:10;", AssinaturaWebhookMercadoPago.manifesto("123", null, "10"));
        assertEquals("ts:10;", AssinaturaWebhookMercadoPago.manifesto(null, " ", "10"));
    }

    @Test
    void hmacConfereComValorConhecido() {
        // HMAC-SHA256("key", "The quick brown fox jumps over the lazy dog"), vetor público.
        assertEquals("f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
                AssinaturaWebhookMercadoPago.hmacSha256Hex("key", "The quick brown fox jumps over the lazy dog"));
    }

    @Test
    void assinaturaValida() {
        String h = header("123456", "req-1", "1704908010");
        assertEquals(Resultado.VALIDA,
                AssinaturaWebhookMercadoPago.validar(h, "req-1", "123456", SEGREDO, AGORA, TOLERANCIA));
    }

    @Test
    void assinaturaInvalidaQuandoAlgoMuda() {
        String h = header("123456", "req-1", "1704908010");
        assertEquals(Resultado.INVALIDA,
                AssinaturaWebhookMercadoPago.validar(h, "req-1", "999999", SEGREDO, AGORA, TOLERANCIA));
        assertEquals(Resultado.INVALIDA,
                AssinaturaWebhookMercadoPago.validar(h, "req-2", "123456", SEGREDO, AGORA, TOLERANCIA));
        assertEquals(Resultado.INVALIDA,
                AssinaturaWebhookMercadoPago.validar(h, "req-1", "123456", "outro-segredo", AGORA, TOLERANCIA));
        assertEquals(Resultado.INVALIDA,
                AssinaturaWebhookMercadoPago.validar("ts=1704908010", "req-1", "123456", SEGREDO, AGORA, TOLERANCIA));
        assertEquals(Resultado.INVALIDA,
                AssinaturaWebhookMercadoPago.validar(null, "req-1", "123456", SEGREDO, AGORA, TOLERANCIA));
        assertEquals(Resultado.INVALIDA,
                AssinaturaWebhookMercadoPago.validar(h, "req-1", "123456", "", AGORA, TOLERANCIA));
    }

    @Test
    void tsAntigoEmSegundosOuMilissegundosERecusado() {
        String antigoSeg = header("1", "r", "1704907000"); // ~17 min antes
        assertEquals(Resultado.EXPIRADA,
                AssinaturaWebhookMercadoPago.validar(antigoSeg, "r", "1", SEGREDO, AGORA, TOLERANCIA));

        String atualMs = header("1", "r", "1704908005000");
        assertEquals(Resultado.VALIDA,
                AssinaturaWebhookMercadoPago.validar(atualMs, "r", "1", SEGREDO, AGORA, TOLERANCIA));

        String antigoMs = header("1", "r", "1704907000000");
        assertEquals(Resultado.EXPIRADA,
                AssinaturaWebhookMercadoPago.validar(antigoMs, "r", "1", SEGREDO, AGORA, TOLERANCIA));
    }
}
