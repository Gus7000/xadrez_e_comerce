package br.unitins.tp1.xadrez.e.comerce.exception.mapper;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.startsWith;

import org.junit.jupiter.api.Test;

import io.quarkus.test.junit.QuarkusTest;

@QuarkusTest
class WebApplicationExceptionMapperTest {

    @Test
    void conflitoViraProblemDetailsComStatus409() {
        given().when().get("/teste-erros/conflito")
                .then()
                .statusCode(409)
                .contentType(startsWith("application/problem+json"))
                .body("type", equalTo("https://example.com/problems/http-409"))
                .body("title", equalTo("Conflict"))
                .body("status", equalTo(409))
                .body("detail", equalTo("Já existe pagamento para este pedido"))
                .body("instance", equalTo("/teste-erros/conflito"))
                .body("timestamp", notNullValue());
    }

    @Test
    void usaOStatusDaPropriaExcecao() {
        given().when().get("/teste-erros/grande")
                .then()
                .statusCode(413)
                .contentType(startsWith("application/problem+json"))
                .body("status", equalTo(413))
                .body("title", equalTo("Request Entity Too Large"))
                .body("detail", equalTo("A imagem enviada ultrapassa o limite de 20 MB."));

        given().when().get("/teste-erros/indisponivel")
                .then()
                .statusCode(503)
                .contentType(startsWith("application/problem+json"))
                .body("status", equalTo(503))
                .body("detail", equalTo("Armazenamento fora do ar"));
    }

    @Test
    void mantemCabecalhosDaRespostaOriginal() {
        given().when().get("/teste-erros/com-header")
                .then()
                .statusCode(429)
                .header("Retry-After", "30")
                .contentType(startsWith("application/problem+json"))
                .body("status", equalTo(429))
                .body("title", equalTo("Too Many Requests"));
    }

    @Test
    void mappersEspecificosContinuamValendo() {
        given().when().get("/teste-erros/nao-encontrado")
                .then()
                .statusCode(404)
                .body("type", equalTo("https://example.com/problems/not-found"))
                .body("title", equalTo("Not Found"))
                .body("detail", equalTo("Imagem não encontrada"));

        given().when().get("/teste-erros/requisicao-ruim")
                .then()
                .statusCode(400)
                .body("type", equalTo("https://example.com/problems/bad-request"))
                .body("title", equalTo("Bad Request"))
                .body("detail", equalTo("Parâmetro inválido"));
    }

    @Test
    void metodoNaoPermitidoTambemSaiComoProblemDetails() {
        given().when().delete("/teste-erros/conflito")
                .then()
                .statusCode(405)
                .contentType(startsWith("application/problem+json"))
                .body("status", equalTo(405));
    }
}
