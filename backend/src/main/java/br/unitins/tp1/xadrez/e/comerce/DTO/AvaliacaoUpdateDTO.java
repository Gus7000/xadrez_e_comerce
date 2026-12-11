package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** PUT /me/avaliacoes/{id}: o conjunto não muda, só nota e comentário. */
public record AvaliacaoUpdateDTO(
        @NotNull(message = "Informe a nota, de 1 a 5 estrelas.")
        @Digits(integer = 1, fraction = 0, message = AvaliacaoNota.MENSAGEM_NOTA)
        @DecimalMin(value = "1", message = AvaliacaoNota.MENSAGEM_NOTA)
        @DecimalMax(value = "5", message = AvaliacaoNota.MENSAGEM_NOTA)
        BigDecimal nota,
        @Size(max = 1000, message = "O comentário pode ter até 1000 caracteres.")
        String comentario) {

    public AvaliacaoUpdateDTO {
        nota = AvaliacaoNota.normalizar(nota);
        comentario = AvaliacaoNota.comentario(comentario);
    }
}
