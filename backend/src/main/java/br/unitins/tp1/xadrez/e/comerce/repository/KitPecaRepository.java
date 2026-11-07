package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import io.quarkus.hibernate.orm.panache.PanacheQuery;

@ApplicationScoped
public class KitPecaRepository implements PanacheRepository<KitPeca> {

    // Listagem do admin: filtro opcional pelo nome do fabricante
    public PanacheQuery<KitPeca> buscar(String q) {
        String jpql = "select k from KitPeca k left join fetch k.fabricante f";
        return Busca.vazia(q)
                ? find(jpql + " order by k.id")
                : find(jpql + " where upper(f.nome) like ?1 order by k.id", Busca.like(q));
    }

    public long contar(String q) {
        return Busca.vazia(q)
                ? count()
                : count("from KitPeca k left join k.fabricante f where upper(f.nome) like ?1", Busca.like(q));
    }
}
