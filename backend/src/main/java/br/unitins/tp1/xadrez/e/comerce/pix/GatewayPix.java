package br.unitins.tp1.xadrez.e.comerce.pix;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import br.unitins.tp1.xadrez.e.comerce.model.Pedido;

/**
 * Quem gera e acompanha a cobrança Pix. Duas implementações: {@link SimuladoGatewayPix}
 * (padrão; dev e testes) e {@link MercadoPagoGatewayPix} (app.pix.gateway=mercadopago).
 * O serviço escolhe pelo {@link GatewaysPix}.
 */
public interface GatewayPix {

    String SIMULADO = "SIMULADO";
    String MERCADOPAGO = "MERCADOPAGO";

    /** Nome gravado na coluna pagamento.gateway. */
    String nome();

    CobrancaPix criarCobranca(Pedido pedido, BigDecimal valor, String idempotencia);

    ConsultaPix consultar(String idExterno);

    EstornoPix estornar(String idExterno, String idempotencia);

    /** Cobrança criada: id no gateway, copia-e-cola, QR em base64 e expiração. */
    record CobrancaPix(String idExterno, String copiaECola, String qrBase64, OffsetDateTime expiraEm) {
    }

    /** Situação do pagamento segundo o gateway (sempre lida do gateway, nunca do webhook). */
    record ConsultaPix(String idExterno, StatusPixGateway status, String statusDetalhe,
            BigDecimal valor, String referenciaExterna) {
    }

    record EstornoPix(ResultadoEstorno resultado) {
    }

    enum ResultadoEstorno {
        APROVADO,
        EM_PROCESSAMENTO
    }
}
