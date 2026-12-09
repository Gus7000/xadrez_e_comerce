package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.util.List;

public record PedidoPreviaResponseDTO(
        List<PedidoPreviaItemResponseDTO> items,
        BigDecimal subtotal,
        BigDecimal desconto,
        BigDecimal frete,
        BigDecimal taxas,
        BigDecimal valorTotal,
        /** null quando o corpo não traz cupomCodigo. */
        CupomValidacaoResponseDTO cupom,
        Boolean cadastroCompleto,
        /** Por que o pedido ainda não pode ser feito; vazio = pode finalizar. */
        List<String> pendencias) {
}
