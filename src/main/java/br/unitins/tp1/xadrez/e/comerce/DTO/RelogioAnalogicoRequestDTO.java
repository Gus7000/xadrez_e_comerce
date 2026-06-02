package br.unitins.tp1.xadrez.e.comerce.DTO;

import com.fasterxml.jackson.annotation.JsonTypeName;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@JsonTypeName("ANALOGICO")
public record RelogioAnalogicoRequestDTO(
    @NotBlank(message = "O modelo não pode estar em branco")
    String modelo,
    @NotBlank(message = "As dimensões não podem estar em branco")
    String dimensoes,
    @NotNull(message = "O fabricante é obrigatório")
    @Positive(message = "O id do fabricante deve ser positivo")
    Long fabricanteId,
    @NotNull(message = "O temBandeira é obrigatório")
    Boolean temBandeira,
    @NotNull(message = "O necessitaPilha é obrigatório")
    Boolean necessitaPilha,
    @NotNull(message = "O mecanismo é obrigatório")
    @Positive(message = "O mecanismo deve ser um valor positivo")
    Integer mecanismo
) implements RelogioRequestDTO {
}
