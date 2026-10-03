package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;

public record EnderecoResponseDTO(
        Long id,
        String rua,
        String numero,
        String complemento,
        String bairro,
        String cep,
        String cidade,
        Long cidadeId,
        String codigoIbge,
        EstadoResponseDTO estado,
        LocalDateTime dataCadastro) {
}
