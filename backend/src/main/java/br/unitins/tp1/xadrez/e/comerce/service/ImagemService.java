package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.DonoImagem;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;

/** Imagens dos componentes e conjuntos, gerenciadas pelo admin. */
public interface ImagemService {

    int MAX_IMAGENS_ATIVAS_POR_DONO = 5;

    /** Imagens ativas do dono, na ordem de exibição. */
    List<Imagem> listar(DonoImagem tipo, Long donoId);

    /** Valida, converte para WebP, grava no storage e registra. A primeira vira principal. */
    Imagem enviar(DonoImagem tipo, Long donoId, byte[] original, String nomeOriginal);

    Imagem definirPrincipal(DonoImagem tipo, Long donoId, Long imagemId);

    void excluir(DonoImagem tipo, Long donoId, Long imagemId);

    /** Para a rota pública: metadados + bytes, inclusive de imagem desativada. */
    ConteudoImagem buscarConteudo(Long imagemId);

    record ConteudoImagem(Imagem imagem, byte[] bytes) {
    }
}
