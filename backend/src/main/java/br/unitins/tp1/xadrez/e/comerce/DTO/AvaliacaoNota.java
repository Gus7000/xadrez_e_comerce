package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

/** Apoio dos DTOs de entrada: nota e comentário chegam normalizados à validação. */
final class AvaliacaoNota {

    static final String MENSAGEM_NOTA = "A nota deve ser um número inteiro de 1 a 5.";

    private AvaliacaoNota() {
    }

    /** 4.0 vira 4 (inteiro); 4.5 continua com casa decimal e reprova em @Digits. */
    static BigDecimal normalizar(BigDecimal nota) {
        if (nota == null) {
            return null;
        }
        BigDecimal semZeros = nota.stripTrailingZeros();
        return semZeros.scale() < 0 ? semZeros.setScale(0) : semZeros;
    }

    /** Espaços das pontas removidos; vazio vira null. */
    static String comentario(String comentario) {
        if (comentario == null) {
            return null;
        }
        String limpo = comentario.strip();
        return limpo.isEmpty() ? null : limpo;
    }
}
