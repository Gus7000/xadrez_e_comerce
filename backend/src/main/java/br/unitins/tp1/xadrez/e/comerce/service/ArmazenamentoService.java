package br.unitins.tp1.xadrez.e.comerce.service;

/**
 * Fronteira com o object storage (S3/Garage). Só lida com bytes e chaves;
 * metadados e regras de quem pode ver/alterar ficam no domínio.
 */
public interface ArmazenamentoService {

    /** Grava (ou substitui) o objeto da chave. */
    void enviar(String chave, byte[] bytes, String contentType);

    /** Devolve os bytes do objeto; NotFoundException se não existir. */
    byte[] buscar(String chave);

    /** Remove o objeto. Idempotente: apagar chave inexistente não é erro. */
    void excluir(String chave);
}
