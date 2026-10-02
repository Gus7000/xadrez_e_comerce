package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EstadoRequestDTO(
        @NotBlank(message = "uf não pode estar em branco")
        @Size(min = 2, max = 2, message = "uf deve conter 2 caracteres")
        String uf,
        @NotBlank(message = "nome não pode estar em branco")
        @Size(max = 50, message = "nome deve ter no máximo 50 caracteres")
        String nome) {
}