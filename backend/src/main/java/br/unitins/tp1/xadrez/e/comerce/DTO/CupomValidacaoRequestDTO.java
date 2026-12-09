package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record CupomValidacaoRequestDTO(
        @NotBlank(message = "codigo é obrigatório")
        @Size(max = 100, message = "codigo deve ter no máximo 100 caracteres")
        String codigo,
        @NotEmpty(message = "items não pode ser vazio")
        List<@Valid PedidoItemRequestDTO> items) {
}
