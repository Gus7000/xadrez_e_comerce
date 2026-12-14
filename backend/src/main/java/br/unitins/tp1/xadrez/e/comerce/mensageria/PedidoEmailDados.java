package br.unitins.tp1.xadrez.e.comerce.mensageria;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Retrato do pedido guardado no outbox (coluna payload, VARCHAR(4000)) e publicado no RabbitMQ.
 *
 * Os quatro primeiros campos existem desde a primeira versão e são obrigatórios. Os demais são
 * OPCIONAIS: mensagens antigas que ainda estão no outbox (ou na fila) não os têm e continuam
 * sendo enviadas; o e-mail mostra só o total. Nulos não são serializados, para economizar espaço.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PedidoEmailDados(
        Long pedidoId,
        String emailCliente,
        String nomeCliente,
        BigDecimal valorTotal,
        List<Item> itens,
        BigDecimal subtotal,
        BigDecimal desconto,
        BigDecimal frete,
        BigDecimal taxas,
        /** PIX, BOLETO, CARTAO_CREDITO ou CARTAO_DEBITO (o "tipo" do PagamentoDTO). */
        String metodoPagamento,
        String codigoPix,
        Endereco endereco) {

    /** Formato da primeira versão (só os campos obrigatórios). */
    public PedidoEmailDados(Long pedidoId, String emailCliente, String nomeCliente, BigDecimal valorTotal) {
        this(pedidoId, emailCliente, nomeCliente, valorTotal, null, null, null, null, null, null, null, null);
    }

    /** Mesmo pedido, sem a lista de itens (usado quando o payload passaria do tamanho da coluna). */
    public PedidoEmailDados semItens() {
        return new PedidoEmailDados(pedidoId, emailCliente, nomeCliente, valorTotal, null, subtotal, desconto,
                frete, taxas, metodoPagamento, codigoPix, endereco);
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Item(String nome, int quantidade, BigDecimal precoUnitario) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Endereco(
            String destinatario,
            String rua,
            String numero,
            String complemento,
            String bairro,
            String cidade,
            String uf,
            String cep) {
    }
}
