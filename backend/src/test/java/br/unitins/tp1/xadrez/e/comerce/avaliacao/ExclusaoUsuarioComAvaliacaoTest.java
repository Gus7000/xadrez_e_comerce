package br.unitins.tp1.xadrez.e.comerce.avaliacao;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.KeycloakAdminService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;

/** A FK avaliacao.usuario_id não pode impedir a exclusão de usuário que o admin já fazia. */
@QuarkusTest
class ExclusaoUsuarioComAvaliacaoTest {

    @Inject
    AvaliacaoDados dados;

    @Inject
    UsuarioService usuarioService;

    @InjectMock
    KeycloakAdminService keycloakAdminService;

    @Test
    void excluirUsuarioRemoveAsAvaliacoesDele() {
        Long jogo = dados.criarJogo("Conjunto Usuário Excluído");
        Usuario saindo = dados.criarUsuario("Ana Souza");
        Usuario fica = dados.criarUsuario("Bruno Lima");
        dados.criarAvaliacao(saindo.getId(), jogo, 5, null);
        Long daOutra = dados.criarAvaliacao(fica.getId(), jogo, 3, null);

        usuarioService.delete(saindo.getId());

        assertEquals(0, dados.contarAvaliacoesDoUsuario(saindo.getId()));
        assertNotNull(dados.avaliacao(daOutra));
        assertEquals(1, dados.contarAvaliacoes(jogo));
    }
}
