package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoAdminResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;

public class AvaliacaoMapper {

    static final String AUTOR_SEM_NOME = "Cliente";

    private AvaliacaoMapper() {
    }

    public static AvaliacaoResponseDTO toResponseDTO(Avaliacao avaliacao) {
        if (avaliacao == null) {
            return null;
        }
        return new AvaliacaoResponseDTO(
                avaliacao.getId(),
                avaliacao.getNota(),
                avaliacao.getComentario(),
                autor(avaliacao.getUsuario()),
                avaliacao.getDataCadastro(),
                avaliacao.getDataAtualizacao());
    }

    public static AvaliacaoAdminResponseDTO toAdminResponseDTO(Avaliacao avaliacao) {
        if (avaliacao == null) {
            return null;
        }
        Usuario usuario = avaliacao.getUsuario();
        return new AvaliacaoAdminResponseDTO(
                avaliacao.getId(),
                avaliacao.getJogo().getId(),
                avaliacao.getJogo().getNome(),
                avaliacao.getNota(),
                avaliacao.getComentario(),
                autor(usuario),
                usuario.getNome(),
                usuario.getEmail(),
                avaliacao.getDataCadastro(),
                avaliacao.getDataAtualizacao());
    }

    /**
     * Nome público do autor: primeiro nome + inicial do último sobrenome ("Ana Souza Lima" → "Ana L.").
     * Um nome só fica como está; sem nome, "Cliente". Nunca usa e-mail: o nome local pode ter vindo
     * do preferred_username do Keycloak, que às vezes é o próprio e-mail; aí também sai "Cliente".
     */
    public static String autor(Usuario usuario) {
        String nome = usuario != null ? usuario.getNome() : null;
        if (nome == null || nome.isBlank() || nome.contains("@")) {
            return AUTOR_SEM_NOME;
        }
        String[] partes = nome.strip().split("\\s+");
        String primeiro = capitalizar(partes[0]);
        if (partes.length == 1) {
            return primeiro;
        }
        String ultimo = partes[partes.length - 1];
        return primeiro + " " + Character.toUpperCase(ultimo.charAt(0)) + ".";
    }

    private static String capitalizar(String palavra) {
        return Character.toUpperCase(palavra.charAt(0)) + palavra.substring(1);
    }
}
