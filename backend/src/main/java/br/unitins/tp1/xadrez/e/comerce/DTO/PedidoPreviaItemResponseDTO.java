package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

public record PedidoPreviaItemResponseDTO(
        Long jogoId,
        String jogoNome,
        /** Mesmo formato de PedidoItemResponseDTO.imagemUrl ("/imagens/{id}"), ou null. */
        String imagemUrl,
        Integer quantidade,
        BigDecimal precoUnitario,
        BigDecimal totalItem,
        Integer estoqueDisponivel) {
}
