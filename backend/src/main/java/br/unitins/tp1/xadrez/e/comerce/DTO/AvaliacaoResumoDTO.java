package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Resumo das avaliações de um conjunto. media tem 1 casa decimal (null sem avaliações);
 * distribuicao sempre traz as chaves 1 a 5.
 */
public record AvaliacaoResumoDTO(
        BigDecimal media,
        long total,
        Map<Integer, Long> distribuicao) {
}
