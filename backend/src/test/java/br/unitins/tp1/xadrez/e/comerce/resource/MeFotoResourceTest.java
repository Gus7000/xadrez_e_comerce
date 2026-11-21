package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.ArmazenamentoService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

/** PUT/DELETE /me/foto com banco H2 real e storage mockado. */
@QuarkusTest
class MeFotoResourceTest {

    @InjectMock
    ArmazenamentoService armazenamento;

    @InjectMock
    UsuarioService usuarioService;

    @Inject
    EntityManager em;

    Long usuarioId;

    @BeforeEach
    void preparar() {
        reset(armazenamento, usuarioService);
        usuarioId = QuarkusTransaction.requiringNew().call(() -> {
            Usuario u = new Usuario();
            u.setEmail("foto-" + System.nanoTime() + "@mail.com");
            u.setKeycloakId("kc-foto-" + System.nanoTime());
            em.persist(u);
            return u.getId();
        });
        Usuario usuario = new Usuario();
        usuario.setId(usuarioId);
        when(usuarioService.obterOuCriarUsuarioLocal()).thenReturn(usuario);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void enviarFotoGravaNaPastaDoUsuario() throws IOException {
        int id = enviarFoto().then()
                .statusCode(200)
                .body("principal", equalTo(true))
                .extract().path("id");
        assertEquals("/imagens/" + id, enviarFotoUrl(id));

        ArgumentCaptor<String> chave = ArgumentCaptor.forClass(String.class);
        verify(armazenamento).enviar(chave.capture(), any(byte[].class), eq("image/webp"));
        assertTrue(chave.getValue().matches("usuarios/" + usuarioId + "/[0-9a-f\\-]{36}\\.webp"), chave.getValue());
        assertEquals((long) id, fotoDoUsuario().getId());
        assertEquals(chave.getValue(), fotoDoUsuario().getChave());
    }

    @Test
    @TestSecurity(user = "admin@mail.com", roles = { "ADMIN", "CLIENTE" })
    void trocarFotoApagaAAntigaDoBancoEDoStorage() throws IOException {
        int antiga = enviarFoto().then().statusCode(200).extract().path("id");
        String chaveAntiga = fotoDoUsuario().getChave();

        int nova = enviarFoto().then().statusCode(200).extract().path("id");

        assertEquals((long) nova, fotoDoUsuario().getId());
        assertNull(QuarkusTransaction.requiringNew().call(() -> em.find(Imagem.class, (long) antiga)));
        verify(armazenamento).excluir(chaveAntiga);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void removerFotoApagaDoBancoEDoStorageEEIdempotente() throws IOException {
        int id = enviarFoto().then().statusCode(200).extract().path("id");
        String chave = fotoDoUsuario().getChave();

        given().when().delete("/me/foto").then().statusCode(204);
        assertNull(fotoDoUsuario());
        assertNull(QuarkusTransaction.requiringNew().call(() -> em.find(Imagem.class, (long) id)));
        verify(armazenamento).excluir(chave);

        reset(armazenamento);
        given().when().delete("/me/foto").then().statusCode(204);
        verify(armazenamento, never()).excluir(anyString());
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void formatoInvalidoDevolve415SemTrocarAFoto() {
        given().multiPart("arquivo", "foto.png", "nao sou imagem".getBytes(StandardCharsets.US_ASCII), "image/png")
                .when().put("/me/foto")
                .then().statusCode(415)
                .contentType(startsWith("application/problem+json"));
        verify(armazenamento, never()).enviar(anyString(), any(byte[].class), anyString());
        assertNull(fotoDoUsuario());
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void semArquivoDevolve400() {
        given().multiPart("outro", "x").when().put("/me/foto").then().statusCode(400);
    }

    @Test
    void semTokenDevolve401() throws IOException {
        enviarFoto().then().statusCode(401);
        given().when().delete("/me/foto").then().statusCode(401);
    }

    private static io.restassured.response.Response enviarFoto() throws IOException {
        return given().multiPart("arquivo", "eu.jpg", ImagemRegrasTest.jpg(200, 200), "image/jpeg")
                .when().put("/me/foto");
    }

    private static String enviarFotoUrl(int id) {
        return br.unitins.tp1.xadrez.e.comerce.mapper.ImagemMapper.URL_BASE + id;
    }

    private Imagem fotoDoUsuario() {
        return QuarkusTransaction.requiringNew().call(() -> {
            Imagem foto = em.find(Usuario.class, usuarioId).getFoto();
            if (foto != null) {
                foto.getChave(); // inicializa o proxy dentro da transação
            }
            return foto;
        });
    }
}
