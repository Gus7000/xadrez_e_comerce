package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Cidade;

public interface CidadeService {
    Cidade findById(Long id);

    Cidade findByCodigoIbge(String codigoIbge);

    List<Cidade> findByEstadoId(Long estadoId);
}