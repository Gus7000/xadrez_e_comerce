package br.unitins.tp1.xadrez.e.comerce.mensageria;

import java.math.BigDecimal;

public record PedidoEmailDados(
        Long pedidoId,
        String emailCliente,
        String nomeCliente,
        BigDecimal valorTotal) {
}
