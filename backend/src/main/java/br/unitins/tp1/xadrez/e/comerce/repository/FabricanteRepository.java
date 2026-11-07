package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Fabricante;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class FabricanteRepository implements PanacheRepository<Fabricante> {

    public PanacheQuery<Fabricante> findByNome(String nome) {
        return find("UPPER(nome) LIKE UPPER(?1) order by id", "%" + nome + "%");
    }

    public Fabricante findByCnpj(String cnpj) {
        return find("cnpj", cnpj).firstResult();
    }

    // Listagem do admin: filtro opcional pelo nome
    public PanacheQuery<Fabricante> buscar(String q) {
        return Busca.vazia(q)
                ? find("order by id")
                : find("upper(nome) like ?1 order by id", Busca.like(q));
    }

    public long contar(String q) {
        return buscar(q).count();
    }
}
