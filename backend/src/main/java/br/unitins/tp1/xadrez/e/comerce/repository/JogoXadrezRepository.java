package br.unitins.tp1.xadrez.e.comerce.repository;

import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class JogoXadrezRepository implements PanacheRepository<JogoXadrez> {

    public PanacheQuery<JogoXadrez> findByKitPeca(Long kitPecaId) {
        return find("kitPeca.id = ?1 order by id", kitPecaId);
    }

    public PanacheQuery<JogoXadrez> findByTabuleiro(Long tabuleiroId) {
        return find("tabuleiro.id = ?1 order by id", tabuleiroId);
    }

    public long contarPorTabuleiro(Long tabuleiroId) {
        return count("tabuleiro.id", tabuleiroId);
    }

    public long contarPorKitPeca(Long kitPecaId) {
        return count("kitPeca.id", kitPecaId);
    }

    public long contarPorRelogio(Long relogioId) {
        return count("relogio.id", relogioId);
    }

    // Listagem do admin: carrega os @ManyToOne de uma vez (evita N+1) e busca no nome do
    // conjunto e nos componentes (tamanho/material do tabuleiro, fabricante do kit, modelo do relógio)
    private static final String SELECT_ADMIN = "select j from JogoXadrez j"
            + " left join fetch j.kitPeca k left join fetch k.fabricante kf"
            + " left join fetch j.tabuleiro t left join fetch t.material tm left join fetch t.fabricante"
            + " left join fetch j.relogio r left join fetch r.fabricante";

    private static final String FROM_CONTAGEM = "from JogoXadrez j"
            + " left join j.kitPeca k left join k.fabricante kf"
            + " left join j.tabuleiro t left join t.material tm left join j.relogio r";

    private static final String FILTRO_ADMIN = " where upper(j.nome) like ?1 or upper(t.tamanho) like ?1"
            + " or upper(tm.nome) like ?1 or upper(kf.nome) like ?1 or upper(r.modelo) like ?1";

    public PanacheQuery<JogoXadrez> buscar(String q) {
        return Busca.vazia(q)
                ? find(SELECT_ADMIN + " order by j.id")
                : find(SELECT_ADMIN + FILTRO_ADMIN + " order by j.id", Busca.like(q));
    }

    public long contar(String q) {
        return Busca.vazia(q) ? count() : count(FROM_CONTAGEM + FILTRO_ADMIN, Busca.like(q));
    }
}
