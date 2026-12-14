package br.unitins.tp1.xadrez.e.comerce.pix;

import java.math.BigDecimal;
import java.util.UUID;

import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import jakarta.enterprise.context.ApplicationScoped;

/**
 * Comportamento de antes do Mercado Pago: chave Pix fictícia, sem QR nem expiração;
 * o admin confirma, recusa ou estorna pelos endpoints /admin/pagamentos/.../simular-*.
 */
@ApplicationScoped
public class SimuladoGatewayPix implements GatewayPix {

    @Override
    public String nome() {
        return SIMULADO;
    }

    @Override
    public CobrancaPix criarCobranca(Pedido pedido, BigDecimal valor, String idempotencia) {
        return new CobrancaPix(UUID.randomUUID().toString(), null, null, null);
    }

    /** No simulado o status só muda pelo admin: o gateway nunca informa nada novo. */
    @Override
    public ConsultaPix consultar(String idExterno) {
        return new ConsultaPix(idExterno, StatusPixGateway.PENDENTE, null, null, null);
    }

    @Override
    public EstornoPix estornar(String idExterno, String idempotencia) {
        return new EstornoPix(ResultadoEstorno.APROVADO);
    }
}
