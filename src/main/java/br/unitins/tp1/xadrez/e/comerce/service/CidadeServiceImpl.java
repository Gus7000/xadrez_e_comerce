package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Cidade;
import br.unitins.tp1.xadrez.e.comerce.repository.CidadeRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class CidadeServiceImpl implements CidadeService {

    @Inject
    CidadeRepository repository;

    @Override
    public Cidade findById(Long id) {
        Cidade cidade = repository.findById(id);
        if (cidade == null) {
            throw new NotFoundException("Cidade não encontrada");
        }
        return cidade;
    }

    @Override
    public Cidade findByCodigoIbge(String codigoIbge) {
        Cidade cidade = repository.findByCodigoIbge(codigoIbge);
        if (cidade == null) {
            throw new NotFoundException("Cidade não encontrada para o código IBGE informado");
        }
        return cidade;
    }

    @Override
    public List<Cidade> findByEstadoId(Long estadoId) {
        return repository.findByEstadoId(estadoId).list();
    }
}