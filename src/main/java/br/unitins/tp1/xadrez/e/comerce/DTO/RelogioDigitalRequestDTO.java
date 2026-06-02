package br.unitins.tp1.xadrez.e.comerce.DTO;

import com.fasterxml.jackson.annotation.JsonTypeName;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.Set;

@JsonTypeName("DIGITAL")
public record RelogioDigitalRequestDTO(
    @NotBlank(message = "O modelo não pode estar em branco")
    String modelo,
    @NotBlank(message = "As dimensões não podem estar em branco")
    String dimensoes,
    @NotNull(message = "O fabricante é obrigatório")
    @Positive(message = "O id do fabricante deve ser positivo")
    Long fabricanteId,
    @NotNull(message = "O incremento é obrigatório")
    Integer incremento,
    @NotNull(message = "O displayDuplo é obrigatório")
    Boolean displayDuplo,
    @NotNull(message = "O temBuzzer é obrigatório")
    Boolean temBuzzer,
    @NotNull(message = "O modoTempo é obrigatório")
    @Size(min = 1, message = "O modoTempo deve conter pelo menos um valor")
    Set<@NotBlank(message = "O modo de tempo não pode estar em branco") String> modoTempo
) implements RelogioRequestDTO {
}
