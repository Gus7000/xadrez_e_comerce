package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Estado;
import br.unitins.tp1.xadrez.e.comerce.repository.EstadoRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class EstadoServiceImpl implements EstadoService {

    @Inject
    EstadoRepository repository;

    @Override
    public List<Estado> findAll() {
        return repository.listAll(Sort.by("nome"));
    }

    @Override
    public Estado findById(Long id) {
        Estado estado = repository.findById(id);
        if (estado == null) {
            throw new NotFoundException("Estado não encontrado");
        }
        return estado;
    }

    @Override
    public Estado create(Estado estado) {
        repository.persist(estado);
        return estado;
    }

    @Override
    public void update(Long id, Estado estado) {
        Estado entidade = findById(id);
        entidade.setUf(estado.getUf());
        entidade.setNome(estado.getNome());
    }

    @Override
    public void delete(Long id) {
        repository.delete(findById(id));
    }
}