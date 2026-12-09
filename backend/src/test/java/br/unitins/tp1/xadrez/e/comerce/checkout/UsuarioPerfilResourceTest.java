package br.unitins.tp1.xadrez.e.comerce.checkout;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItem;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.UUID;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

import br.unitins.tp1.xadrez.e.comerce.DTO.UsuarioPerfilUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.KeycloakAdminService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import br.unitins.tp1.xadrez.e.comerce.validation.CpfValidator;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.narayana.jta.QuarkusTransactionException;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;
import jakarta.ws.rs.ProcessingException;

/** PUT /me/perfil com banco real e Keycloak simulado (nunca chama o Keycloak de verdade). */
@QuarkusTest
class UsuarioPerfilResourceTest {

    private static final String URL = "/me/perfil";

    @Inject
    CheckoutDados dados;

    @Inject
    UsuarioService usuarioService;

    @InjectMock
    JsonWebToken jwt;

    @InjectMock
    KeycloakAdminService keycloak;

    Usuario cliente;
    String kc;

    @BeforeEach
    void setUp() {
        kc = "kc-perfil-" + UUID.randomUUID();
        cliente = dados.criarCliente(kc, false);
        when(jwt.getSubject()).thenReturn(kc);
    }

    private static String corpo(String nome, String cpf) {
        return "{\"nome\":\"" + nome + "\",\"cpf\":\"" + cpf + "\",\"telefone\":\"(63) 99999-0000\"}";
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void salvaNoBancoEDepoisNoKeycloak() {
        String cpf = CheckoutDados.novoCpf();

        given().contentType(ContentType.JSON).body(corpo("Maria Nova", CpfValidator.formatar(cpf)))
                .when().put(URL)
                .then().statusCode(200);

        Usuario salvo = dados.usuario(cliente.getId());
        assertEquals("Maria Nova", salvo.getNome());
        assertEquals(cpf, salvo.getCpf(), "grava só os dígitos");
        verify(keycloak).atualizarNomeUsuario(kc, "Maria Nova");
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cpfDeOutraContaDevolve409SemTocarNoKeycloak() {
        String cpf = CheckoutDados.novoCpf();
        Usuario outro = dados.criarCliente("kc-dono-" + UUID.randomUUID(), false);
        // Conta antiga com o CPF gravado pontuado: ainda assim é o mesmo CPF.
        dados.definirCpf(outro.getId(), CpfValidator.formatar(cpf));

        given().contentType(ContentType.JSON).body(corpo("Maria Nova", cpf))
                .when().put(URL)
                .then().statusCode(409)
                .contentType("application/problem+json")
                .body("detail", equalTo("Este CPF já está cadastrado em outra conta."));

        Usuario semMudanca = dados.usuario(cliente.getId());
        assertEquals(cliente.getNome(), semMudanca.getNome());
        assertEquals(null, semMudanca.getCpf());
        verify(keycloak, never()).atualizarNomeUsuario(anyString(), anyString());
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void manterOProprioCpfNaoEhDuplicado() {
        String cpf = CheckoutDados.novoCpf();
        dados.definirCpf(cliente.getId(), cpf);

        given().contentType(ContentType.JSON).body(corpo("Maria", cpf))
                .when().put(URL)
                .then().statusCode(200);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cpfComDigitosInvalidosDevolveErroNoCampo() {
        for (String invalido : new String[] { "123.456.789-00", "000.000.000-00", "11111111111", "1234567890" }) {
            given().contentType(ContentType.JSON).body(corpo("Maria", invalido))
                    .when().put(URL)
                    .then().statusCode(422)
                    .contentType("application/problem+json")
                    .body("errors.field", hasItem("cpf"))
                    .body("errors.find { it.field == 'cpf' }.message", equalTo("CPF inválido. Confira os 11 dígitos."));
        }
        verify(keycloak, never()).atualizarNomeUsuario(anyString(), anyString());
    }

    @Test
    void semTokenDevolve401() {
        given().contentType(ContentType.JSON).body(corpo("Maria", "12345678909"))
                .when().put(URL)
                .then().statusCode(401);
    }

    @Test
    @TestSecurity(user = "admin@mail.com", roles = "ADMIN")
    void roleErradaDevolve403() {
        given().contentType(ContentType.JSON).body(corpo("Maria", "12345678909"))
                .when().put(URL)
                .then().statusCode(403);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void falhaNoKeycloakDesfazOBanco() {
        doThrow(new ProcessingException("Keycloak fora do ar")).when(keycloak).atualizarNomeUsuario(kc, "Maria Nova");

        given().contentType(ContentType.JSON).body(corpo("Maria Nova", CheckoutDados.novoCpf()))
                .when().put(URL)
                .then().statusCode(502)
                .contentType("application/problem+json");

        Usuario semMudanca = dados.usuario(cliente.getId());
        assertEquals(cliente.getNome(), semMudanca.getNome());
        assertEquals(null, semMudanca.getCpf());
    }

    @Test
    void commitQueFalhaDepoisDoKeycloakDevolveONomeAntigo() {
        String nomeAntigo = cliente.getNome();

        // Simula o commit falhando depois de o Keycloak já ter sido atualizado.
        assertThrows(QuarkusTransactionException.class, () -> QuarkusTransaction.requiringNew().run(() -> {
            usuarioService.atualizarPerfil(new UsuarioPerfilUpdateDTO("Maria Nova", CheckoutDados.novoCpf(), "63999990000"));
            QuarkusTransaction.setRollbackOnly();
        }));

        InOrder ordem = inOrder(keycloak);
        ordem.verify(keycloak).atualizarNomeUsuario(kc, "Maria Nova");
        ordem.verify(keycloak).atualizarNomeUsuario(kc, nomeAntigo);
        assertEquals(nomeAntigo, dados.usuario(cliente.getId()).getNome());
    }
}
