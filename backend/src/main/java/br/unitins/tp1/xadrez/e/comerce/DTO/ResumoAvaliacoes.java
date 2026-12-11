package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

/** Média (1 casa decimal) e total de avaliações de um conjunto, para o DTO do catálogo. */
public record ResumoAvaliacoes(BigDecimal media, long total) {
}
