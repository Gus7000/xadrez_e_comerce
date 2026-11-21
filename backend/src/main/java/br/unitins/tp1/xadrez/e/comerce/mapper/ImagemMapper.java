package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.DTO.ImagemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;

public class ImagemMapper {

    public static final String URL_BASE = "/imagens/";

    public static ImagemResponseDTO toResponseDTO(Imagem imagem) {
        if (imagem == null)
            return null;
        return new ImagemResponseDTO(
            imagem.getId(),
            URL_BASE + imagem.getId(),
            imagem.isPrincipal(),
            imagem.getOrdem(),
            imagem.getTamanhoBytes()
        );
    }
}
