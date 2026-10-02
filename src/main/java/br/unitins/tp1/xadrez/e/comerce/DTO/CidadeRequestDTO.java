package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CidadeRequestDTO(
        @NotBlank(message = "nome não pode estar em branco")
        @Size(max = 100, message = "nome deve ter no máximo 100 caracteres")
        String nome,
        @Size(max = 7, message = "codigoIbge deve ter no máximo 7 caracteres")
        String codigoIbge,
        @NotNull(message = "estadoId é obrigatório")
        Long estadoId) {
}