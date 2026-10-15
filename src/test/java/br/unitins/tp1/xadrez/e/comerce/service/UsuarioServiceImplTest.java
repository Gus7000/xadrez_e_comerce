package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import br.unitins.tp1.xadrez.e.comerce.DTO.UsuarioPerfilUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import org.keycloak.representations.idm.UserRepresentation;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import jakarta.ws.rs.WebApplicationException;

@QuarkusTest
class UsuarioServiceImplTest {

    @Inject
    UsuarioService usuarioService;

    @InjectMock
    UsuarioRepository usuarioRepository;

    @InjectMock
    EnderecoRepository enderecoRepository;

    @InjectMock
    PedidoRepository pedidoRepository;

    @InjectMock
    JsonWebToken jwt;

    @InjectMock
    KeycloakAdminService keycloakAdminService;

    @BeforeEach
    void setUp() {
        reset(usuarioRepository, enderecoRepository, pedidoRepository, jwt, keycloakAdminService);
    }

    @Test
    void shouldCreateLocalUserWhenItDoesNotExist() {
        when(jwt.getSubject()).thenReturn("kc-user-1");
        when(jwt.getClaim("email")).thenReturn("user@mail.com");
        when(jwt.getClaim("nome")).thenReturn("Usuario Teste");
        when(usuarioRepository.findByKeycloakId("kc-user-1")).thenReturn(null);

        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        assertEquals("kc-user-1", usuario.getKeycloakId());
        assertEquals("user@mail.com", usuario.getEmail());
        assertEquals("Usuario Teste", usuario.getNome());
        assertFalse(usuario.isCadastroCompleto());
    }

    @Test
    void shouldPromoteExistingKeycloakUserWhenLocalUserHasNoKeycloakId() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("user@mail.com");
        usuario.setKeycloakId(null);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);

        UserRepresentation keycloakUser = buildKeycloakUser("kc-existing-1", "user@mail.com", "User");
        when(keycloakAdminService.obterUsuarioPorEmail("user@mail.com")).thenReturn(keycloakUser);
        doNothing().when(keycloakAdminService).promoverParaAdmin("kc-existing-1");

        usuarioService.promoteToAdmin("1");

        assertEquals("kc-existing-1", usuario.getKeycloakId());
        verify(keycloakAdminService).promoverParaAdmin("kc-existing-1");
    }

    @Test
    void shouldFailToPromoteWhenKeycloakUserDoesNotExist() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("missing@mail.com");
        usuario.setKeycloakId(null);

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(keycloakAdminService.obterUsuarioPorEmail("missing@mail.com")).thenReturn(null);

        jakarta.ws.rs.NotFoundException exception = assertThrows(jakarta.ws.rs.NotFoundException.class,
                () -> usuarioService.promoteToAdmin("1"));

        assertEquals("Usuário Keycloak não encontrado durante a promoção", exception.getMessage());
    }

    @Test
    void shouldUpdateProfileSuccessfully() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setKeycloakId("kc-user-1");
        usuario.setNome(null);
        usuario.setCpf(null);
        usuario.setTelefone(null);
        usuario.setCadastroCompleto(false);

        when(jwt.getSubject()).thenReturn("kc-user-1");
        when(usuarioRepository.findByKeycloakId("kc-user-1")).thenReturn(usuario);

        @SuppressWarnings("unchecked")
        PanacheQuery<Endereco> query = (PanacheQuery<Endereco>) org.mockito.Mockito.mock(PanacheQuery.class);
        when(enderecoRepository.findByUsuarioId(1L)).thenReturn(query);
        when(query.firstResult()).thenReturn(null);

        UsuarioPerfilUpdateDTO dto = new UsuarioPerfilUpdateDTO(
                "Usuario Teste",
                "12345678900",
                "62999990000");

        Usuario atualizado = usuarioService.atualizarPerfil(dto);

        assertFalse(atualizado.isCadastroCompleto());
        assertEquals("Usuario Teste", atualizado.getNome());
        assertEquals("12345678900", atualizado.getCpf());
        assertEquals("62999990000", atualizado.getTelefone());
    }

    @Test
    void shouldRejectDemotingTheLastAdminWithBadRequest() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setEmail("admin@mail.com");
        usuario.setKeycloakId("kc-admin-1");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(keycloakAdminService.countUsersWithRealmRole("ADMIN")).thenReturn(1);

        WebApplicationException exception = assertThrows(WebApplicationException.class, () -> usuarioService.demoteFromAdmin("1"));

        assertEquals(400, exception.getResponse().getStatus());
        assertEquals("Não é possível remover o último administrador", exception.getMessage());
    }

    @Test
    void shouldRejectDeletingUserWithOrderInProgress() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setKeycloakId("kc-user-1");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(pedidoRepository.existeEmAndamentoPorUsuarioId(1L)).thenReturn(true);

        WebApplicationException exception = assertThrows(WebApplicationException.class,
                () -> usuarioService.delete("1"));

        assertEquals(409, exception.getResponse().getStatus());
        assertEquals("Não é possível remover usuário com pedido em andamento", exception.getMessage());
        verify(keycloakAdminService, never()).deletarUsuario("kc-user-1");
        verify(usuarioRepository, never()).delete(usuario);
    }

    @Test
    void shouldRejectDeletingTheLastAdmin() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setKeycloakId("kc-admin-1");

        when(usuarioRepository.findById(1L)).thenReturn(usuario);
        when(keycloakAdminService.possuiRoleRealm("kc-admin-1", "ADMIN")).thenReturn(true);
        when(keycloakAdminService.countUsersWithRealmRole("ADMIN")).thenReturn(1);

        WebApplicationException exception = assertThrows(WebApplicationException.class,
                () -> usuarioService.delete("1"));

        assertEquals(400, exception.getResponse().getStatus());
        assertEquals("Não é possível remover o último administrador", exception.getMessage());
        verify(keycloakAdminService, never()).deletarUsuario("kc-admin-1");
        verify(usuarioRepository, never()).delete(usuario);
    }

    private UserRepresentation buildKeycloakUser(String id, String email, String firstName) {
        UserRepresentation user = new UserRepresentation();
        user.setId(id);
        user.setEmail(email);
        user.setFirstName(firstName);
        return user;
    }
}
