package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class AvaliacaoRepository implements PanacheRepository<Avaliacao> {

    /** Média (sem arredondar) e total de avaliações de um conjunto. */
    public record Agregado(double media, long total) {
    }

    /** Ordem das listagens; a data (e o id) desempata. */
    public enum Ordem {
        RECENTES("a.dataCadastro desc, a.id desc"),
        MAIOR_NOTA("a.nota desc, a.dataCadastro desc, a.id desc"),
        MENOR_NOTA("a.nota asc, a.dataCadastro desc, a.id desc");

        final String jpql;

        Ordem(String jpql) {
            this.jpql = jpql;
        }
    }

    /** Lista pública: o autor vem no mesmo SELECT (sem N+1). */
    public PanacheQuery<Avaliacao> buscarPorJogo(Long jogoId, Ordem ordem) {
        return find("select a from Avaliacao a join fetch a.usuario where a.jogo.id = ?1 order by " + ordem.jpql, jogoId);
    }

    public long contarPorJogo(Long jogoId) {
        return count("jogo.id", jogoId);
    }

    /** Quantidade por nota (só as notas que têm avaliação). */
    public Map<Integer, Long> distribuicao(Long jogoId) {
        Map<Integer, Long> mapa = new HashMap<>();
        getEntityManager()
                .createQuery("select a.nota, count(a) from Avaliacao a where a.jogo.id = ?1 group by a.nota", Object[].class)
                .setParameter(1, jogoId)
                .getResultList()
                .forEach(linha -> mapa.put(((Number) linha[0]).intValue(), ((Number) linha[1]).longValue()));
        return mapa;
    }

    /** Média e total de vários conjuntos numa consulta só; conjunto sem avaliação fica fora do mapa. */
    public Map<Long, Agregado> agregadosPorJogos(Collection<Long> jogoIds) {
        Map<Long, Agregado> mapa = new HashMap<>();
        if (jogoIds.isEmpty()) {
            return mapa;
        }
        getEntityManager()
                .createQuery("select a.jogo.id, avg(a.nota), count(a) from Avaliacao a"
                        + " where a.jogo.id in :ids group by a.jogo.id", Object[].class)
                .setParameter("ids", jogoIds)
                .getResultList()
                .forEach(linha -> mapa.put(((Number) linha[0]).longValue(),
                        new Agregado(((Number) linha[1]).doubleValue(), ((Number) linha[2]).longValue())));
        return mapa;
    }

    public Avaliacao findByUsuarioEJogo(Long usuarioId, Long jogoId) {
        return find("usuario.id = ?1 and jogo.id = ?2", usuarioId, jogoId).firstResult();
    }

    public Avaliacao findByIdEUsuario(Long id, Long usuarioId) {
        return find("id = ?1 and usuario.id = ?2", id, usuarioId).firstResult();
    }

    public long deleteByUsuario(Long usuarioId) {
        return delete("usuario.id", usuarioId);
    }

    // Moderação: filtros opcionais por conjunto e nota, mais recentes primeiro.
    // O "where" é montado só com os filtros informados (parâmetro nulo no JPQL quebra no Postgres).
    public PanacheQuery<Avaliacao> buscarAdmin(Long jogoId, Integer nota) {
        return find("select a from Avaliacao a join fetch a.usuario join fetch a.jogo" + filtroAdmin(jogoId, nota)
                + " order by a.dataCadastro desc, a.id desc", parametros(jogoId, nota));
    }

    public long contarAdmin(Long jogoId, Integer nota) {
        return count("from Avaliacao a" + filtroAdmin(jogoId, nota), parametros(jogoId, nota));
    }

    private static String filtroAdmin(Long jogoId, Integer nota) {
        List<String> condicoes = new ArrayList<>();
        if (jogoId != null) {
            condicoes.add("a.jogo.id = :jogoId");
        }
        if (nota != null) {
            condicoes.add("a.nota = :nota");
        }
        return condicoes.isEmpty() ? "" : " where " + String.join(" and ", condicoes);
    }

    private static Map<String, Object> parametros(Long jogoId, Integer nota) {
        Map<String, Object> parametros = new HashMap<>();
        if (jogoId != null) {
            parametros.put("jogoId", jogoId);
        }
        if (nota != null) {
            parametros.put("nota", nota);
        }
        return parametros;
    }
}
