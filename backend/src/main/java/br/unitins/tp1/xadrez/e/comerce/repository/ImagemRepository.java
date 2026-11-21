package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.Optional;

import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class ImagemRepository implements PanacheRepository<Imagem> {

    public Optional<Imagem> findByChave(String chave) {
        return find("chave", chave).firstResultOptional();
    }
}
