package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.Collection;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class ImagemRepository implements PanacheRepository<Imagem> {

    public Optional<Imagem> findByChave(String chave) {
        return find("chave", chave).firstResultOptional();
    }

    /**
     * Chaves de TODAS as imagens (ativas e desativadas) numa consulta só,
     * sem carregar as entidades. Usado pela reconciliação do bucket.
     */
    public Set<String> listarChaves() {
        return new HashSet<>(getEntityManager()
                .createQuery("select i.chave from Imagem i", String.class)
                .getResultList());
    }

    /** Das chaves informadas, quais têm registro (ativo ou não) na tabela imagem. */
    public Set<String> chavesExistentes(Collection<String> chaves) {
        if (chaves.isEmpty()) {
            return Set.of();
        }
        return new HashSet<>(getEntityManager()
                .createQuery("select i.chave from Imagem i where i.chave in :chaves", String.class)
                .setParameter("chaves", chaves)
                .getResultList());
    }
}
