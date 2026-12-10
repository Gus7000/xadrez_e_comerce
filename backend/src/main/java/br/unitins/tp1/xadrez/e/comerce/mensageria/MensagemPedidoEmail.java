package br.unitins.tp1.xadrez.e.comerce.mensageria;

public record MensagemPedidoEmail(
        Long eventoId,
        EventoPedidoEmailTipo tipo,
        PedidoEmailDados pedido) {
}
