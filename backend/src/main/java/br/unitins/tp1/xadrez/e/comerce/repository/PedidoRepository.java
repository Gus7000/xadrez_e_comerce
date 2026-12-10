package br.unitins.tp1.xadrez.e.comerce.repository;

import java.time.LocalDateTime;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

@ApplicationScoped
public class PedidoRepository implements PanacheRepository<Pedido> {

	@Inject
	EntityManager entityManager;

	// Listagem do admin: mais recentes primeiro
	public List<Pedido> findPageAllWithItems(int page, int size) {
		List<Long> ids = entityManager.createQuery("SELECT p.id FROM Pedido p ORDER BY p.id DESC", Long.class)
				.setFirstResult(page * size)
				.setMaxResults(size)
				.getResultList();

		return fetchByIdsWithItems(ids, "DESC");
	}

	public List<Pedido> findPageByUsuarioIdWithItems(Long usuarioId, int page, int size) {
		List<Long> ids = entityManager.createQuery("SELECT p.id FROM Pedido p WHERE p.usuario.id = :usuarioId ORDER BY p.id", Long.class)
				.setParameter("usuarioId", usuarioId)
				.setFirstResult(page * size)
				.setMaxResults(size)
				.getResultList();

		return fetchByIdsWithItems(ids, "ASC");
	}

	public Pedido findByIdWithItems(Long id) {
		return find("SELECT DISTINCT p FROM Pedido p LEFT JOIN FETCH p.items i LEFT JOIN FETCH i.jogo LEFT JOIN FETCH p.pagamento WHERE p.id = ?1", id)
				.firstResult();
	}

	private List<Pedido> fetchByIdsWithItems(List<Long> ids, String ordem) {
		if (ids == null || ids.isEmpty()) {
			return List.of();
		}

		return find("SELECT DISTINCT p FROM Pedido p LEFT JOIN FETCH p.items i LEFT JOIN FETCH i.jogo LEFT JOIN FETCH p.pagamento WHERE p.id IN ?1 ORDER BY p.id " + ordem, ids)
				.list();
	}

	public Pedido findByUsuarioAndId(Long usuarioId, Long id) {
		return find("usuario.id = ?1 and id = ?2", usuarioId, id).firstResult();
	}

	public Pedido findByUsuarioAndIdForUpdate(Long usuarioId, Long id) {
		Pedido pedido = findByIdForUpdate(id);
		if (pedido == null || pedido.getUsuario() == null || !pedido.getUsuario().getId().equals(usuarioId)) {
		    return null;
		}
		return pedido;
	}

	public Pedido findByIdForUpdate(Long id) {
		List<?> ids = entityManager.createNativeQuery("SELECT id FROM pedido WHERE id = ?1 FOR UPDATE")
				.setParameter(1, id)
				.getResultList();
		return ids.isEmpty() ? null : entityManager.find(Pedido.class, id);
	}

	public List<Long> findIdsAguardandoPagamentoAte(LocalDateTime limite, int maximo) {
		return entityManager.createQuery(
		        "select p.id from Pedido p where p.status = :status and p.dataCadastro <= :limite order by p.dataCadastro, p.id",
		        Long.class)
		        .setParameter("status", PedidoStatus.AGUARDANDO_PAGAMENTO)
		        .setParameter("limite", limite)
		        .setMaxResults(maximo)
		        .getResultList();
	}

	public boolean existeEmAndamentoPorUsuarioId(Long usuarioId) {
		return count("usuario.id = ?1 and status in ?2", usuarioId,
				List.of(PedidoStatus.AGUARDANDO_PAGAMENTO, PedidoStatus.PAGO, PedidoStatus.ENVIADO_PARA_ENTREGA)) > 0;
	}

	public long countByUsuarioAndCupom(Usuario usuario, CupomDesconto cupom) {
		return count("usuario = ?1 and cupom = ?2 and status in ?3",
				usuario,
				cupom,
				List.of(PedidoStatus.AGUARDANDO_PAGAMENTO, PedidoStatus.PAGO, PedidoStatus.ENVIADO_PARA_ENTREGA, PedidoStatus.ENTREGUE));
	}

}
