package br.unitins.tp1.xadrez.e.comerce.mapper;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.mensageria.PedidoEmailDados;
import br.unitins.tp1.xadrez.e.comerce.model.EnderecoPedido;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoPix;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;

/** Monta o retrato do pedido que vai para o outbox de e-mail (chamado dentro da transação). */
public final class PedidoEmailDadosMapper {

    private static final String NOME_ITEM_PADRAO = "Conjunto de xadrez";

    private PedidoEmailDadosMapper() {
    }

    /**
     * @param pagamento pagamento atual do pedido (ou null). Vem do repositório, e não de
     *                  pedido.getPagamento(): inicializar esse lado inverso da associação deixaria
     *                  o Pedido apontando para um pagamento que a mesma transação pode apagar
     *                  (nova tentativa depois de uma recusa).
     */
    public static PedidoEmailDados de(Pedido pedido, Pagamento pagamento) {
        return new PedidoEmailDados(
                pedido.getId(),
                pedido.getUsuario().getEmail(),
                pedido.getUsuario().getNome(),
                pedido.getValorTotal(),
                itens(pedido.getItems()),
                pedido.getSubtotal(),
                pedido.getDesconto(),
                pedido.getFrete(),
                pedido.getTaxas(),
                pagamento == null ? null : PagamentoMapper.resolveTipo(pagamento),
                codigoPix(pagamento),
                endereco(pedido.getEnderecoPedido()));
    }

    private static List<PedidoEmailDados.Item> itens(List<PedidoItem> itens) {
        if (itens == null || itens.isEmpty()) {
            return null;
        }
        return itens.stream()
                .map(item -> new PedidoEmailDados.Item(nome(item), item.getQuantidade(), item.getPrecoUnitario()))
                .toList();
    }

    /** O retrato do nome (jogoNome) não existe em pedidos antigos/seed: cai no nome atual do conjunto. */
    private static String nome(PedidoItem item) {
        if (item.getJogoNome() != null && !item.getJogoNome().isBlank()) {
            return item.getJogoNome();
        }
        if (item.getJogo() != null && item.getJogo().getNome() != null) {
            return item.getJogo().getNome();
        }
        return NOME_ITEM_PADRAO;
    }

    /** Só faz sentido mostrar a chave enquanto o pagamento Pix está pendente. */
    private static String codigoPix(Pagamento pagamento) {
        if (pagamento instanceof PagamentoPix pix && pix.getStatus() == PagamentoStatus.PENDENTE) {
            // Pix real: código copia-e-cola; simulado: a chave fictícia de sempre.
            return pix.getPixCopiaCola() != null ? pix.getPixCopiaCola() : pix.getChavePix();
        }
        return null;
    }

    private static PedidoEmailDados.Endereco endereco(EnderecoPedido endereco) {
        if (endereco == null || endereco.getRua() == null) {
            return null;
        }
        return new PedidoEmailDados.Endereco(
                endereco.getNomeDestinatario(),
                endereco.getRua(),
                endereco.getNumero(),
                endereco.getComplemento(),
                endereco.getBairro(),
                endereco.getCidade(),
                endereco.getUf(),
                endereco.getCep());
    }
}
