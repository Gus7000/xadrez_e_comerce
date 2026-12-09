package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Pedido;

/**
 * Modelo de estoque: baixa na criação do pedido; devolve uma única vez quando o pedido
 * sai de AGUARDANDO_PAGAMENTO ou PAGO para CANCELADO/ESTORNADO. Pedido já enviado ou
 * entregue não devolve (a mercadoria saiu). Pagamento aprovado/recusado não mexe no estoque.
 */
public interface EstoqueService {

    /** Leitura para a prévia: uma mensagem por jogo sem unidades suficientes. Não grava nada. */
    List<String> pendencias(CalculoPedido calculo);

    /** Baixa atômica (UPDATE condicional). Sem estoque: 400 com a mesma mensagem da pendência. */
    void baixar(CalculoPedido calculo);

    /** Chamar ANTES de mudar o status: devolve só se o pedido ainda segura o estoque. */
    void devolver(Pedido pedido);
}
