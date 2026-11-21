package br.unitins.tp1.xadrez.e.comerce.service;

/** Resultado do {@link ProcessadorImagem}: sempre WebP, já redimensionado. */
public record ImagemProcessada(byte[] bytes, String contentType, int largura, int altura) {

    public long tamanhoBytes() {
        return bytes.length;
    }
}
