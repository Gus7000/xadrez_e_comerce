package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Email;

public record UsuarioResponseDTO(
        Long id,
        @Email
        String email,
        String nome,
        String keycloakId,
        LocalDateTime dataCadastro,
        /** null sem foto ou quando o usuário ainda não está sincronizado no banco. */
        String fotoUrl) {
}
