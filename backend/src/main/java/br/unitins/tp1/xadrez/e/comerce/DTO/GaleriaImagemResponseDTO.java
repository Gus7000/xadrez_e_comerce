package br.unitins.tp1.xadrez.e.comerce.DTO;

/**
 * Item da galeria de um conjunto. {@code origem} diz de onde a foto vem
 * (jogo-xadrez, tabuleiro, kit-peca ou relogio) e {@code principal} marca só
 * a foto principal do CONJUNTO (a mesma de {@code imagemPrincipalUrl}).
 */
public record GaleriaImagemResponseDTO(
    Long id,
    String url,
    boolean principal,
    int ordem,
    long tamanho,
    String origem
) {
}
