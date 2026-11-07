package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class TabuleiroRepository implements PanacheRepository<Tabuleiro> {

    public PanacheQuery<Tabuleiro> findByTamanho(String tamanho) {
        return find("UPPER(tamanho) LIKE UPPER(?1) order by id", "%" + tamanho + "%");
    }

    public PanacheQuery<Tabuleiro> findByMaterial(Long materialId) {
        return find("material.id = ?1 order by id", materialId);
    }

    // Listagem do admin: filtro opcional por tamanho, material ou fabricante
    private static final String FILTRO_ADMIN =
            " where upper(t.tamanho) like ?1 or upper(m.nome) like ?1 or upper(f.nome) like ?1";

    public PanacheQuery<Tabuleiro> buscar(String q) {
        String jpql = "select t from Tabuleiro t left join fetch t.material m left join fetch t.fabricante f";
        return Busca.vazia(q)
                ? find(jpql + " order by t.id")
                : find(jpql + FILTRO_ADMIN + " order by t.id", Busca.like(q));
    }

    public long contar(String q) {
        return Busca.vazia(q)
                ? count()
                : count("from Tabuleiro t left join t.material m left join t.fabricante f" + FILTRO_ADMIN, Busca.like(q));
    }
}
