package br.unitins.tp1.xadrez.e.comerce.checkout;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.UUID;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;

/** POST /me/cupons/validar com banco real: regras do pedido, nada gravado. */
@QuarkusTest
class MeCupomResourceTest {

    private static final String URL = "/me/cupons/validar";

    @Inject
    CheckoutDados dados;

    @InjectMock
    JsonWebToken jwt;

    Usuario cliente;
    Long jogoId;

    @BeforeEach
    void setUp() {
        String kc = "kc-cupom-" + UUID.randomUUID();
        cliente = dados.criarCliente(kc, true);
        when(jwt.getSubject()).thenReturn(kc);
        jogoId = dados.criarJogo("Jogo Cupom", 100.00, 10);
    }

    private String corpo(String codigo, long jogo, int quantidade) {
        return "{\"codigo\":\"" + codigo + "\",\"items\":[{\"jogoId\":" + jogo + ",\"quantidade\":" + quantidade + "}]}";
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomFixoDevolveODescontoCalculado() {
        String codigo = dados.cupomValido(TipoCupomDesconto.FIXO, "25.00");

        given().contentType(ContentType.JSON).body(corpo(codigo, jogoId, 2))
                .when().post(URL)
                .then().statusCode(200)
                .body("codigo", equalTo(codigo))
                .body("tipo", equalTo("FIXO"))
                .body("valor", equalTo(25.0f))
                .body("desconto", equalTo(25.0f))
                .body("freteGratis", equalTo(false))
                .body("dataValidade", equalTo(LocalDate.now().plusDays(30).toString()));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomPercentualCalculaSobreOsItens() {
        String codigo = dados.cupomValido(TipoCupomDesconto.PERCENTUAL, "10.00");

        given().contentType(ContentType.JSON).body(corpo(codigo, jogoId, 3))
                .when().post(URL)
                .then().statusCode(200)
                .body("tipo", equalTo("PERCENTUAL"))
                .body("desconto", equalTo(30.0f));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void freteGratisNaoTemDescontoEmReais() {
        String codigo = dados.cupomValido(TipoCupomDesconto.FRETEGRATIS, "0");

        given().contentType(ContentType.JSON).body(corpo(codigo, jogoId, 1))
                .when().post(URL)
                .then().statusCode(200)
                .body("desconto", equalTo(0.0f))
                .body("freteGratis", equalTo(true));
    }

    @Test
    void semTokenDevolve401() {
        given().contentType(ContentType.JSON).body(corpo("X", 1, 1))
                .when().post(URL)
                .then().statusCode(401);
    }

    @Test
    @TestSecurity(user = "admin@mail.com", roles = "ADMIN")
    void roleErradaDevolve403() {
        given().contentType(ContentType.JSON).body(corpo("X", 1, 1))
                .when().post(URL)
                .then().statusCode(403);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void corpoInvalidoDevolveErrosPorCampo() {
        given().contentType(ContentType.JSON).body("{\"codigo\":\"\",\"items\":[]}")
                .when().post(URL)
                .then().statusCode(422)
                .contentType("application/problem+json")
                .body("errors.field", hasItems("codigo", "items"));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomInexistenteDevolve404() {
        given().contentType(ContentType.JSON).body(corpo("NAO-EXISTE", jogoId, 1))
                .when().post(URL)
                .then().statusCode(404)
                .contentType("application/problem+json")
                .body("detail", equalTo("Cupom não encontrado."));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void jogoInexistenteDevolve404() {
        String codigo = dados.cupomValido(TipoCupomDesconto.FIXO, "5");

        given().contentType(ContentType.JSON).body(corpo(codigo, 999_999, 1))
                .when().post(URL)
                .then().statusCode(404)
                .body("detail", equalTo("Jogo não encontrado"));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomInativo() {
        String codigo = dados.criarCupom(TipoCupomDesconto.FIXO, "5", false, null, null, 0, false);
        esperar400(codigo, "Cupom inativo");
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomExpirado() {
        String codigo = dados.criarCupom(TipoCupomDesconto.FIXO, "5", true, LocalDate.now().minusDays(1), null, 0, false);
        esperar400(codigo, "Cupom expirado");
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomQueAtingiuOLimite() {
        String codigo = dados.criarCupom(TipoCupomDesconto.FIXO, "5", true, null, 3, 3, false);
        esperar400(codigo, "Cupom esgotado");
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomPorUsuarioJaUsado() {
        String codigo = dados.criarCupom(TipoCupomDesconto.FIXO, "5", true, null, null, 0, true);
        dados.criarPedidoComCupom(cliente.getId(), codigo, PedidoStatus.PAGO);
        esperar400(codigo, "Você já utilizou este cupom");
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void validarNaoGravaNada() {
        String codigo = dados.cupomValido(TipoCupomDesconto.PERCENTUAL, "10");
        CheckoutDados.Retrato antes = dados.estado(jogoId, codigo);

        for (int i = 0; i < 3; i++) {
            given().contentType(ContentType.JSON).body(corpo(codigo, jogoId, 2))
                    .when().post(URL)
                    .then().statusCode(200);
        }

        assertEquals(antes, dados.estado(jogoId, codigo));
    }

    private void esperar400(String codigo, String mensagem) {
        CheckoutDados.Retrato antes = dados.estado(jogoId, codigo);

        given().contentType(ContentType.JSON).body(corpo(codigo, jogoId, 1))
                .when().post(URL)
                .then().statusCode(400)
                .contentType("application/problem+json")
                .body("detail", equalTo(mensagem))
                .body("errors", nullValue());

        assertEquals(antes, dados.estado(jogoId, codigo));
    }

}
