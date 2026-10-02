package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Cidade;

public interface CidadeService {
    List<Cidade> findAll();

    Cidade findById(Long id);

    List<Cidade> findByEstadoId(Long estadoId);

    Cidade create(Cidade cidade);

    void update(Long id, Cidade cidade);

    void delete(Long id);
}