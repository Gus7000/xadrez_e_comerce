package br.unitins.tp1.xadrez.e.comerce.avaliacao;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.everyItem;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;

/** Moderação: listar com filtros e remover. */
@QuarkusTest
@TestSecurity(user = "admin@mail.com", roles = "ADMIN")
class AvaliacaoAdminResourceTest {

    @Inject
    AvaliacaoDados dados;

    @Test
    void listaComFiltroPorConjuntoENota() {
        Long jogo = dados.criarJogo("Conjunto Moderado");
        dados.avaliacaoDeComprador("Ana Souza", jogo, 1);
        dados.avaliacaoDeComprador("Bruno Lima", jogo, 5);
        dados.avaliacaoDeComprador("Carla Dias", jogo, 1);
        dados.avaliacaoDeComprador("Outro", dados.criarJogo("Outro conjunto"), 1);

        given().queryParam("jogoId", jogo).when().get("/admin/avaliacoes").then()
                .statusCode(200)
                .body("totalItems", equalTo(3))
                .body("items.jogoId", everyItem(equalTo(jogo.intValue())))
                .body("items[0].jogoNome", equalTo("Conjunto Moderado"))
                .body("items[0].usuarioNome", equalTo("Carla Dias"));

        given().queryParam("jogoId", jogo).queryParam("nota", 1).queryParam("pageSize", 1).when().get("/admin/avaliacoes").then()
                .statusCode(200)
                .body("totalItems", equalTo(2))
                .body("totalPages", equalTo(2))
                .body("items.size()", equalTo(1))
                .body("items.nota", everyItem(equalTo(1)));
    }

    @Test
    void filtroDeNotaInvalidoResponde400() {
        given().queryParam("nota", 7).when().get("/admin/avaliacoes").then().statusCode(400);
    }

    @Test
    void removeAvaliacao() {
        Long jogo = dados.criarJogo("Conjunto Remoção");
        Long id = dados.avaliacaoDeComprador("Ana Souza", jogo, 1);

        given().when().delete("/admin/avaliacoes/" + id).then().statusCode(204);

        assertNull(dados.avaliacao(id));
        assertEquals(0, dados.contarAvaliacoes(jogo));
        given().when().delete("/admin/avaliacoes/" + id).then().statusCode(404);
    }

    @Test
    void adminNaoUsaRotasDoCliente() {
        Usuario qualquer = dados.criarUsuario("Ana");
        given().when().get("/me/avaliacoes/jogo/" + qualquer.getId()).then().statusCode(403);
    }
}
