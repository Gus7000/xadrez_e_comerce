package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.util.List;

public record JogoXadrezClienteResponseDTO(
    Long id,
    String nome,
    double preco,
    String descricao,
    KitPecaClienteResponseDTO kitPeca,
    TabuleiroClienteResponseDTO tabuleiro,
    RelogioClienteResponseDTO relogio,
    /** Foto principal do conjunto (adicional principal; senão a do tabuleiro), ou null. */
    String imagemPrincipalUrl,
    /** Adicionais do conjunto, depois tabuleiro, kit e relógio (só ativas, cada grupo em ordem). */
    List<GaleriaImagemResponseDTO> galeria,
    /** Unidades à venda (>= 0). O front só exibe; quem decide a compra é a prévia e o POST /me/pedidos. */
    Integer estoqueDisponivel
) {
}