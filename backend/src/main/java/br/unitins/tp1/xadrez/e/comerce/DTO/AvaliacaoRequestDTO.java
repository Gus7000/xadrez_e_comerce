package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * POST /me/avaliacoes. A nota chega como número para que 4.5 responda 422
 * (o Jackson truncaria para 4 num campo inteiro).
 */
public record AvaliacaoRequestDTO(
        @NotNull(message = "Informe o conjunto avaliado.")
        Long jogoId,
        @NotNull(message = "Informe a nota, de 1 a 5 estrelas.")
        @Digits(integer = 1, fraction = 0, message = AvaliacaoNota.MENSAGEM_NOTA)
        @DecimalMin(value = "1", message = AvaliacaoNota.MENSAGEM_NOTA)
        @DecimalMax(value = "5", message = AvaliacaoNota.MENSAGEM_NOTA)
        BigDecimal nota,
        @Size(max = 1000, message = "O comentário pode ter até 1000 caracteres.")
        String comentario) {

    public AvaliacaoRequestDTO {
        nota = AvaliacaoNota.normalizar(nota);
        comentario = AvaliacaoNota.comentario(comentario);
    }
}
