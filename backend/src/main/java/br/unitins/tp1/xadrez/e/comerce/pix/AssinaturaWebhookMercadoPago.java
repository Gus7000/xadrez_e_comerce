package br.unitins.tp1.xadrez.e.comerce.pix;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Valida o header x-signature dos webhooks do Mercado Pago.
 *
 * Formato do header (doc de Webhooks): "ts=1704908010,v1=<hex>". Manifesto e algoritmo seguem o
 * validador oficial (github.com/mercadopago/sdk-nodejs, src/utils/webhook/index.ts):
 * "id:{data.id};request-id:{x-request-id};ts:{ts};", omitindo id/request-id ausentes,
 * HMAC-SHA256 com a assinatura secreta, em hex, comparado em tempo constante.
 * O ts vem em segundos; valores com 13+ dígitos são tratados como milissegundos.
 */
public final class AssinaturaWebhookMercadoPago {

    public enum Resultado {
        VALIDA,
        INVALIDA,
        EXPIRADA
    }

    private AssinaturaWebhookMercadoPago() {
    }

    public static Resultado validar(String xSignature, String xRequestId, String dataId, String segredo,
            Instant agora, Duration tolerancia) {
        if (segredo == null || segredo.isBlank() || xSignature == null || xSignature.isBlank()) {
            return Resultado.INVALIDA;
        }
        String ts = null;
        String v1 = null;
        for (String parte : xSignature.split(",")) {
            int igual = parte.indexOf('=');
            if (igual <= 0) {
                continue;
            }
            String chave = parte.substring(0, igual).trim().toLowerCase();
            String valor = parte.substring(igual + 1).trim();
            if (valor.isEmpty()) {
                continue;
            }
            if ("ts".equals(chave)) {
                ts = valor;
            } else if ("v1".equals(chave)) {
                v1 = valor;
            }
        }
        if (ts == null || v1 == null || !ts.matches("\\d{1,19}")) {
            return Resultado.INVALIDA;
        }

        String esperado = hmacSha256Hex(segredo, manifesto(dataId, xRequestId, ts));
        boolean confere = MessageDigest.isEqual(
                esperado.getBytes(StandardCharsets.US_ASCII),
                v1.toLowerCase().getBytes(StandardCharsets.US_ASCII));
        if (!confere) {
            return Resultado.INVALIDA;
        }

        long numero = Long.parseLong(ts);
        Instant momento = ts.length() >= 13 ? Instant.ofEpochMilli(numero) : Instant.ofEpochSecond(numero);
        if (Duration.between(momento, agora).abs().compareTo(tolerancia) > 0) {
            return Resultado.EXPIRADA;
        }
        return Resultado.VALIDA;
    }

    static String manifesto(String dataId, String requestId, String ts) {
        StringBuilder sb = new StringBuilder();
        if (dataId != null && !dataId.isBlank()) {
            sb.append("id:").append(dataId.trim()).append(';');
        }
        if (requestId != null && !requestId.isBlank()) {
            sb.append("request-id:").append(requestId.trim()).append(';');
        }
        return sb.append("ts:").append(ts).append(';').toString();
    }

    static String hmacSha256Hex(String segredo, String mensagem) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(segredo.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(mensagem.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException("HMAC-SHA256 indisponível", e);
        }
    }
}
