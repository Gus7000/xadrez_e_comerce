package br.unitins.tp1.xadrez.e.comerce.mapper;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.EnderecoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.MeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.UsuarioResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;

public class UsuarioMapper {

    public static UsuarioResponseDTO toResponseDTO(Usuario usuario) {
        return toResponseDTO(usuario, usuario.getEmail(), usuario.getNome());
    }

    /** Usuário do banco com e-mail/nome vindos do Keycloak. */
    public static UsuarioResponseDTO toResponseDTO(Usuario usuario, String email, String nome) {
        return new UsuarioResponseDTO(
                usuario.getId(),
                email,
                nome,
                usuario.getKeycloakId(),
                usuario.getDataCadastro(),
                fotoUrl(usuario));
    }

    /** Usuário que só existe no Keycloak (ainda não sincronizado no banco): sem id local e sem foto. */
    public static UsuarioResponseDTO toResponseDTONaoSincronizado(String keycloakId, String email, String nome) {
        return new UsuarioResponseDTO(null, email, nome, keycloakId, null, null);
    }

    public static MeResponseDTO toMeResponseDTO(Usuario usuario, String nome, List<EnderecoResponseDTO> enderecos) {
        return new MeResponseDTO(
                usuario.getId(),
                usuario.getEmail(),
                usuario.getKeycloakId(),
                nome,
                usuario.getTelefone(),
                usuario.getCpf(),
                usuario.isCadastroCompleto(),
                enderecos,
                usuario.getDataCadastro(),
                fotoUrl(usuario));
    }

    /** Único ponto que monta a URL da foto de perfil. */
    public static String fotoUrl(Usuario usuario) {
        return usuario == null ? null : ImagemMapper.url(usuario.getFoto());
    }
}
