package br.unitins.tp1.xadrez.e.comerce.DTO;

public record ViaCepResponseDTO(
        String cep,
        String logradouro,
        String complemento,
        String bairro,
        String localidade,
        String uf,
        String ibge,
        Boolean erro,
        boolean servicoIndisponivel) {
}