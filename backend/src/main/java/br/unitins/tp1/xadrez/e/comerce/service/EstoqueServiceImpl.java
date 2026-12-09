package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;

@ApplicationScoped
public class EstoqueServiceImpl implements EstoqueService {

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    /** Mensagem única para a pendência da prévia e para o 400 do POST /me/pedidos. */
    static String mensagemEstoqueInsuficiente(String jogoNome, int disponivel) {
        if (disponivel <= 0) {
            return jogoNome + ": esgotado.";
        }
        if (disponivel == 1) {
            return jogoNome + ": só resta 1 unidade.";
        }
        return jogoNome + ": só restam " + disponivel + " unidades.";
    }

    @Override
    public List<String> pendencias(CalculoPedido calculo) {
        List<String> pendencias = new ArrayList<>();
        calculo.quantidadePorJogo().forEach((jogo, quantidade) -> {
            if (quantidade > jogo.getEstoqueDisponivel()) {
                pendencias.add(mensagemEstoqueInsuficiente(jogo.getNome(), jogo.getEstoqueDisponivel()));
            }
        });
        return pendencias;
    }

    @Override
    public void baixar(CalculoPedido calculo) {
        // Ordem fixa por id: duas compras com os mesmos jogos travam as linhas na mesma ordem (sem deadlock).
        List<Map.Entry<JogoXadrez, Integer>> porId = new ArrayList<>(calculo.quantidadePorJogo().entrySet());
        porId.sort(Comparator.comparing(entry -> entry.getKey().getId()));

        for (Map.Entry<JogoXadrez, Integer> entry : porId) {
            JogoXadrez jogo = entry.getKey();
            if (jogoXadrezRepository.baixarEstoque(jogo.getId(), entry.getValue()) == 0) {
                // A exceção desfaz a transação inteira, inclusive as baixas anteriores.
                Integer atual = jogoXadrezRepository.estoqueAtual(jogo.getId());
                throw new BadRequestException(mensagemEstoqueInsuficiente(jogo.getNome(), atual == null ? 0 : atual));
            }
        }
    }

    @Override
    public void devolver(Pedido pedido) {
        if (pedido == null || !seguraEstoque(pedido.getStatus()) || pedido.getItems() == null) {
            return;
        }
        Map<Long, Integer> porJogo = new TreeMap<>();
        for (PedidoItem item : pedido.getItems()) {
            if (item.getJogo() != null && item.getJogo().getId() != null) {
                porJogo.merge(item.getJogo().getId(), item.getQuantidade(), Integer::sum);
            }
        }
        porJogo.forEach(jogoXadrezRepository::devolverEstoque);
    }

    private static boolean seguraEstoque(PedidoStatus status) {
        return status == PedidoStatus.AGUARDANDO_PAGAMENTO || status == PedidoStatus.PAGO;
    }
}
