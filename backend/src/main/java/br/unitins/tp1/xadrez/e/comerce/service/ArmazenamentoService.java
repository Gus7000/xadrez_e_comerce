package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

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

    /**
     * Lista todos os objetos do bucket (chave e data de modificação), seguindo
     * a paginação do S3 (ListObjectsV2) até o fim.
     */
    List<ObjetoArmazenado> listar();

    /**
     * Remove vários objetos (DeleteObjects, em lotes de até 1000 chaves).
     * Idempotente: chave que já não existe conta como removida.
     *
     * @return quantas chaves foram removidas (ou já não existiam)
     */
    int excluirVarios(Collection<String> chaves);

    /** Um objeto do bucket: só a chave opaca e quando foi gravado. */
    record ObjetoArmazenado(String chave, Instant modificadoEm) {
    }
}
