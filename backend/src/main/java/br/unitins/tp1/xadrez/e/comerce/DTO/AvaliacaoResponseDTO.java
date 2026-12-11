package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;

/**
 * Avaliação na vitrine. Sem dados pessoais: o autor sai como "Ana S."
 * (nunca e-mail, CPF ou id do usuário).
 */
public record AvaliacaoResponseDTO(
        Long id,
        int nota,
        String comentario,
        String autor,
        LocalDateTime dataCadastro,
        LocalDateTime dataAtualizacao) {
}
