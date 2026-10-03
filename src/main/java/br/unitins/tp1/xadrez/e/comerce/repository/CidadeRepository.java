package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Cidade;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class CidadeRepository implements PanacheRepository<Cidade> {

	public PanacheQuery<Cidade> findByEstadoId(Long estadoId) {
		return find("estado.id = ?1 order by nome", estadoId);
	}

	public Cidade findByCodigoIbge(String codigoIbge) {
		return find("codigoIbge", codigoIbge).firstResult();
	}
}