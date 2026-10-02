package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Cidade;
import br.unitins.tp1.xadrez.e.comerce.repository.CidadeRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class CidadeServiceImpl implements CidadeService {

    @Inject
    CidadeRepository repository;

    @Override
    public List<Cidade> findAll() {
        return repository.listAll(Sort.by("nome"));
    }

    @Override
    public Cidade findById(Long id) {
        Cidade cidade = repository.findById(id);
        if (cidade == null) {
            throw new NotFoundException("Cidade não encontrada");
        }
        return cidade;
    }

    @Override
    public List<Cidade> findByEstadoId(Long estadoId) {
        return repository.findByEstadoId(estadoId).list();
    }

    @Override
    public Cidade create(Cidade cidade) {
        repository.persist(cidade);
        return cidade;
    }

    @Override
    public void update(Long id, Cidade cidade) {
        Cidade entidade = findById(id);
        entidade.setNome(cidade.getNome());
        entidade.setCodigoIbge(cidade.getCodigoIbge());
        entidade.setEstado(cidade.getEstado());
    }

    @Override
    public void delete(Long id) {
        repository.delete(findById(id));
    }
}