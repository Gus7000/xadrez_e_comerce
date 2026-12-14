package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class PagamentoRepository implements PanacheRepository<Pagamento> {

    public Pagamento findByPedidoId(Long pedidoId) {
        return find("pedido.id", pedidoId).firstResult();
    }

    public Long findPedidoIdDoPagamento(Long pagamentoId) {
        return getEntityManager()
                .createQuery("select p.pedido.id from Pagamento p where p.id = :id", Long.class)
                .setParameter("id", pagamentoId)
                .getResultStream().findFirst().orElse(null);
    }

    public Pagamento findByGatewayETransacao(String gateway, String identificadorTransacao) {
        return find("gateway = ?1 and identificadorTransacao = ?2", gateway, identificadorTransacao).firstResult();
    }

    /** Pix pendentes do gateway cuja expiração é posterior a {@code desde} (os mais antigos primeiro). */
    public java.util.List<Long> idsPixPendentes(String gateway, java.time.OffsetDateTime desde, int limite) {
        return getEntityManager().createQuery(
                "select p.id from PagamentoPix p where p.gateway = :gateway and p.status = :status"
                        + " and p.pixExpiraEm > :desde order by p.pixExpiraEm", Long.class)
                .setParameter("gateway", gateway)
                .setParameter("status", br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus.PENDENTE)
                .setParameter("desde", desde)
                .setMaxResults(limite)
                .getResultList();
    }

    public java.util.List<Pagamento> findByUsuarioId(Long usuarioId) {
        return find("pedido.usuario.id", usuarioId).list();
    }
}
