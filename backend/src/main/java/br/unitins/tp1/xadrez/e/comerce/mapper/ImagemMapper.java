package br.unitins.tp1.xadrez.e.comerce.mapper;

import java.util.ArrayList;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.GaleriaImagemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ImagemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;

public class ImagemMapper {

    public static final String URL_BASE = "/imagens/";

    /** "/imagens/{id}", ou null sem imagem. Não inicializa proxy LAZY (só lê o id). */
    public static String url(Imagem imagem) {
        return imagem == null ? null : URL_BASE + imagem.getId();
    }

    /** Só as ativas, em ordem. */
    public static List<ImagemResponseDTO> ativas(List<Imagem> imagens) {
        return Imagem.ativasEmOrdem(imagens).stream().map(ImagemMapper::toResponseDTO).toList();
    }

    /**
     * Galeria do conjunto: adicionais, tabuleiro, kit e relógio, nessa ordem,
     * só ativas. Uma imagem pertence a um único dono, então não há repetição.
     */
    public static List<GaleriaImagemResponseDTO> galeria(JogoXadrez jogo) {
        Imagem principal = jogo.imagemPrincipal();
        List<GaleriaImagemResponseDTO> galeria = new ArrayList<>();
        adicionar(galeria, jogo.getImagensAdicionais(), "jogo-xadrez", principal);
        if (jogo.getTabuleiro() != null) {
            adicionar(galeria, jogo.getTabuleiro().getImagens(), "tabuleiro", principal);
        }
        if (jogo.getKitPeca() != null) {
            adicionar(galeria, jogo.getKitPeca().getImagens(), "kit-peca", principal);
        }
        if (jogo.getRelogio() != null) {
            adicionar(galeria, jogo.getRelogio().getImagens(), "relogio", principal);
        }
        return galeria;
    }

    private static void adicionar(List<GaleriaImagemResponseDTO> galeria, List<Imagem> imagens, String origem,
            Imagem principal) {
        for (Imagem imagem : Imagem.ativasEmOrdem(imagens)) {
            galeria.add(new GaleriaImagemResponseDTO(imagem.getId(), url(imagem), imagem == principal,
                    imagem.getOrdem(), imagem.getTamanhoBytes(), origem));
        }
    }

    public static ImagemResponseDTO toResponseDTO(Imagem imagem) {
        if (imagem == null)
            return null;
        return new ImagemResponseDTO(
            imagem.getId(),
            url(imagem),
            imagem.isPrincipal(),
            imagem.getOrdem(),
            imagem.getTamanhoBytes()
        );
    }
}
