package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class PedidoItemRepository implements PanacheRepository<PedidoItem> {

    /** A imagem aparece como retrato em algum item de pedido. */
    public boolean existePorImagem(Long imagemId) {
        return count("imagem.id", imagemId) > 0;
    }

    /** Dos ids informados, os que aparecem como retrato em algum pedido (uma consulta só). */
    public Set<Long> imagensEmPedidos(Collection<Long> imagemIds) {
        if (imagemIds.isEmpty()) {
            return Set.of();
        }
        return new HashSet<>(getEntityManager()
                .createQuery("select distinct i.imagem.id from PedidoItem i where i.imagem.id in :ids", Long.class)
                .setParameter("ids", imagemIds)
                .getResultList());
    }

    /** Compra verificada: o usuário tem algum pedido ENTREGUE com este conjunto. */
    public boolean existeEntreguePorUsuarioEJogo(Long usuarioId, Long jogoId) {
        return count("pedido.usuario.id = ?1 and jogo.id = ?2 and pedido.status = ?3",
                usuarioId, jogoId, PedidoStatus.ENTREGUE) > 0;
    }

    /** O conjunto já foi vendido em algum pedido. */
    public boolean existePorJogo(Long jogoId) {
        return count("jogo.id", jogoId) > 0;
    }
}
