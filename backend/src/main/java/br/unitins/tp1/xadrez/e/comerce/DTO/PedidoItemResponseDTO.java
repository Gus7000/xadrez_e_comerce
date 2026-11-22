package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

public record PedidoItemResponseDTO(
        Long id,
        Long jogoId,
        String jogoNome,
        int quantidade,
        BigDecimal precoUnitario,
        BigDecimal totalItem,
        /** Foto do conjunto no momento da compra ("/imagens/{id}"), ou null. */
        String imagemUrl) {
}
