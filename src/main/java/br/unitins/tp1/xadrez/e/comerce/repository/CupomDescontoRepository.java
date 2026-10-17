package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import io.quarkus.hibernate.orm.panache.PanacheQuery;

@ApplicationScoped
public class CupomDescontoRepository implements PanacheRepository<CupomDesconto> {

    // Listagem do admin: filtro opcional pelo código
    public PanacheQuery<CupomDesconto> buscar(String q) {
        return Busca.vazia(q)
                ? find("order by id")
                : find("upper(codigo) like ?1 order by id", Busca.like(q));
    }

    public long contar(String q) {
        return buscar(q).count();
    }
}
