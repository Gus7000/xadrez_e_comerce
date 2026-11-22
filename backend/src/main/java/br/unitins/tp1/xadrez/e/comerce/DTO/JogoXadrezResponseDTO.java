package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;


public record JogoXadrezResponseDTO(
    Long id,
    String nome,
    double preco,
    BigDecimal custoProducao,
    String descricao,
    int estoqueDisponivel,
    KitPecaResponseDTO kitPeca,
    TabuleiroResponseDTO tabuleiro,
    RelogioResponseDTO relogio,
    LocalDateTime dataCadastro,
    /** Foto principal do conjunto (adicional principal; senão a do tabuleiro), ou null. */
    String imagemPrincipalUrl,
    /** Adicionais do conjunto, depois tabuleiro, kit e relógio (só ativas, cada grupo em ordem). */
    List<GaleriaImagemResponseDTO> galeria
) {
}
