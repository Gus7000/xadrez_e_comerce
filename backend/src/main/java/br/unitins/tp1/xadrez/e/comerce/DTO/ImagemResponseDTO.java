package br.unitins.tp1.xadrez.e.comerce.DTO;

/**
 * Imagem exposta pela API. A {@code url} é relativa ("/imagens/{id}"): o
 * conteúdo é servido pela própria API, nunca por link direto do bucket.
 */
public record ImagemResponseDTO(
    Long id,
    String url,
    boolean principal,
    int ordem,
    long tamanho
) {
}
