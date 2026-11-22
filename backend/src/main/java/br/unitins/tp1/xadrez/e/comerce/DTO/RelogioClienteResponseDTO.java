package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

public record RelogioClienteResponseDTO(
    Long id,
    String modelo,
    String dimensoes,
    FabricanteClienteResponseDTO fabricante,
    RelogioDigitalClienteResponseDTO relogioDigital,
    RelogioAnalogicoClienteResponseDTO relogioAnalogico,
    /** Fotos ativas, em ordem. Fica de fora do JSON quando o componente vem dentro de um conjunto (lá vale a galeria). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    List<ImagemResponseDTO> imagens
) {
}