package br.unitins.tp1.xadrez.e.comerce.DTO;

public record CidadeResponseDTO(
        Long id,
        String nome,
        String codigoIbge,
        Long estadoId,
        String uf,
        String estadoNome) {
}