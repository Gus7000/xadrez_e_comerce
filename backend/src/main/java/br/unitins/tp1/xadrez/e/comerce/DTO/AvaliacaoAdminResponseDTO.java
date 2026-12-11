package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;

/** Moderação (só ADMIN): inclui o conjunto e quem escreveu. */
public record AvaliacaoAdminResponseDTO(
        Long id,
        Long jogoId,
        String jogoNome,
        int nota,
        String comentario,
        String autor,
        String usuarioNome,
        String usuarioEmail,
        LocalDateTime dataCadastro,
        LocalDateTime dataAtualizacao) {
}
