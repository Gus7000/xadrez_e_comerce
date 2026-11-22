package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

public record TabuleiroClienteResponseDTO(
    Long id,
    String tamanho,
    MaterialResponseDTO material,
    FabricanteClienteResponseDTO fabricante,
    /** Fotos ativas, em ordem. Fica de fora do JSON quando o componente vem dentro de um conjunto (lá vale a galeria). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    List<ImagemResponseDTO> imagens
) {
}