package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class RelogioRepository implements PanacheRepository<Relogio> {
    public PanacheQuery<Relogio> findByMarca(String marca){
        return find("SELECT r FROM Relogio r WHERE UPPER(r.modelo) LIKE UPPER(?1) order by r.id",
                "%" + marca + "%");
    }

    // Listagem do admin: filtro opcional por modelo ou fabricante
    public PanacheQuery<Relogio> buscar(String q) {
        String jpql = "select r from Relogio r left join fetch r.fabricante f";
        return Busca.vazia(q)
                ? find(jpql + " order by r.id")
                : find(jpql + " where upper(r.modelo) like ?1 or upper(f.nome) like ?1 order by r.id", Busca.like(q));
    }

    public long contar(String q) {
        return Busca.vazia(q)
                ? count()
                : count("from Relogio r left join r.fabricante f where upper(r.modelo) like ?1 or upper(f.nome) like ?1",
                        Busca.like(q));
    }
}
