package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

public record TabuleiroResponseDTO(
    Long id,
    String tamanho,
    BigDecimal custoProducao,
    MaterialResponseDTO material,
    FabricanteResponseDTO fabricante,
    LocalDateTime dataCadastro,
    /** Fotos ativas, em ordem. Fica de fora do JSON quando o componente vem dentro de um conjunto (lá vale a galeria). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    List<ImagemResponseDTO> imagens
) {
}
