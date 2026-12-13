package br.unitins.tp1.xadrez.e.comerce.pix;

/** Status do gateway reduzido ao que importa para o pedido. */
public enum StatusPixGateway {
    PENDENTE,
    APROVADO,
    RECUSADO,
    /** Cancelado pelo gateway; no Pix, normalmente vencido sem pagamento. */
    CANCELADO,
    /** Devolvido (reembolso ou chargeback). */
    ESTORNADO,
    DESCONHECIDO;

    /**
     * Mapeia o campo "status" de GET /v1/payments/{id} (lista da referência da API de Payments:
     * pending, approved, authorized, in_process, in_mediation, rejected, cancelled, refunded,
     * charged_back).
     */
    public static StatusPixGateway doMercadoPago(String status) {
        if (status == null) {
            return DESCONHECIDO;
        }
        return switch (status) {
            case "approved" -> APROVADO;
            case "pending", "in_process", "in_mediation", "authorized" -> PENDENTE;
            case "rejected" -> RECUSADO;
            case "cancelled" -> CANCELADO;
            case "refunded", "charged_back" -> ESTORNADO;
            default -> DESCONHECIDO;
        };
    }
}
