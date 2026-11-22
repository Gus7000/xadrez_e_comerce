package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.Duration;

import br.unitins.tp1.xadrez.e.comerce.DTO.ReconciliacaoResponseDTO;

/**
 * Limpa "arquivos soltos": objetos do bucket cuja chave não existe na tabela
 * imagem (nem como imagem desativada). Nunca apaga objeto com registro.
 */
public interface ReconciliacaoArmazenamentoService {

    /** Reconcilia usando a idade mínima configurada (app.s3.reconciliacao.idade-minima). */
    ReconciliacaoResponseDTO reconciliar();

    /**
     * Reconcilia ignorando objetos mais novos que {@code idadeMinima}
     * (margem para uploads em andamento). Zero considera todos.
     */
    ReconciliacaoResponseDTO reconciliar(Duration idadeMinima);
}
