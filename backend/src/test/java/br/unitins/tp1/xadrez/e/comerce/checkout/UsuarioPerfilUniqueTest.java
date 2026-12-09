package br.unitins.tp1.xadrez.e.comerce.checkout;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.sql.SQLException;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.UsuarioPerfilUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import br.unitins.tp1.xadrez.e.comerce.service.KeycloakAdminService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.ws.rs.WebApplicationException;

/**
 * Corrida: a checagem prévia não viu o CPF, mas outra conta gravou o mesmo antes do UPDATE.
 * A violação do unique no flush tem que virar 409, sem chamar o Keycloak.
 */
@QuarkusTest
class UsuarioPerfilUniqueTest {

    @Inject
    UsuarioService usuarioService;

    @InjectMock
    UsuarioRepository usuarioRepository;

    @InjectMock
    EnderecoRepository enderecoRepository;

    @InjectMock
    JsonWebToken jwt;

    @InjectMock
    KeycloakAdminService keycloak;

    @Test
    @SuppressWarnings("unchecked")
    void violacaoDoUniqueNoFlushViraConflito() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setKeycloakId("kc-1");
        when(jwt.getSubject()).thenReturn("kc-1");
        when(usuarioRepository.findByKeycloakId("kc-1")).thenReturn(usuario);
        when(usuarioRepository.existeCpfEmOutraConta(anyString(), anyLong())).thenReturn(false);
        PanacheQuery<Endereco> semEndereco = mock(PanacheQuery.class);
        when(enderecoRepository.findByUsuarioId(1L)).thenReturn(semEndereco);
        doThrow(new ConstraintViolationException("duplicate key", new SQLException("23505"), "uk_usuario_cpf"))
                .when(usuarioRepository).flush();

        WebApplicationException erro = assertThrows(WebApplicationException.class,
                () -> usuarioService.atualizarPerfil(new UsuarioPerfilUpdateDTO("Maria", "12345678909", "63999990000")));

        assertEquals(409, erro.getResponse().getStatus());
        assertEquals("Este CPF já está cadastrado em outra conta.", erro.getMessage());
        verify(keycloak, never()).atualizarNomeUsuario(anyString(), anyString());
    }
}
