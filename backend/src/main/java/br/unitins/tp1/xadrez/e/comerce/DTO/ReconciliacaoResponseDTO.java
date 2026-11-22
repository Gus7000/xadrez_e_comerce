package br.unitins.tp1.xadrez.e.comerce.DTO;

/**
 * Resultado de uma reconciliação do bucket com a tabela imagem.
 *
 * @param verificados objetos listados no bucket
 * @param ignorados   objetos sem registro que NÃO foram apagados (mais novos que a
 *                    idade mínima ou além do limite por execução)
 * @param apagados    objetos sem registro apagados nesta execução
 */
public record ReconciliacaoResponseDTO(int verificados, int ignorados, int apagados) {
}
