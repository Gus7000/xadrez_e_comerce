package br.unitins.tp1.xadrez.e.comerce.mensageria;

import java.util.List;

/**
 * Dados prontos para os templates de e-mail de pedido (valores já formatados em pt-BR).
 * Campos opcionais ficam nulos (ou a lista vazia) quando a mensagem é do formato antigo.
 */
public record EmailPedidoVisao(
        String assunto,
        /** Texto curto que os clientes de e-mail mostram ao lado do assunto. */
        String preheader,
        String saudacao,
        Long pedidoId,
        String linkPedido,
        String rotuloBotao,
        /** cid: da logo anexada inline. */
        String logoCid,
        List<Item> itens,
        String subtotal,
        /** Só preenchido quando há desconto. */
        String desconto,
        String frete,
        String taxas,
        String total,
        String metodoPagamento,
        String codigoPix,
        /** Linhas do endereço de entrega; vazia se a mensagem não trouxer endereço. */
        List<String> endereco) {

    public record Item(String nome, int quantidade, String precoUnitario, String totalLinha) {
    }
}
