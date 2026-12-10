package br.unitins.tp1.xadrez.e.comerce.repository;

import java.time.LocalDateTime;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.PedidoEmailOutbox;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import io.quarkus.panache.common.Page;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class PedidoEmailOutboxRepository implements PanacheRepository<PedidoEmailOutbox> {

    public List<PedidoEmailOutbox> listarProntos(LocalDateTime agora, int limite) {
        return find("emailEnviadoEm is null and proximaTentativaEm <= ?1 order by id", agora)
                .page(Page.ofSize(limite))
                .list();
    }
}
