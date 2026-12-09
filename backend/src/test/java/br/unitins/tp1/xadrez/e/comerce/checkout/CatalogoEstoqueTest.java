package br.unitins.tp1.xadrez.e.comerce.checkout;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasKey;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;

/** estoqueDisponivel no catálogo público e estoque zero permitido no admin. */
@QuarkusTest
class CatalogoEstoqueTest {

    @Inject
    JogoXadrezRepository jogoRepository;

    /** Um conjunto completo (kit + tabuleiro) do seed, com o estoque ajustado pelo teste. */
    private Long conjuntoComEstoque(int estoque) {
        return QuarkusTransaction.requiringNew().call(() -> {
            JogoXadrez jogo = jogoRepository.find("kitPeca is not null and tabuleiro is not null order by id").firstResult();
            jogo.setEstoqueDisponivel(estoque);
            return jogo.getId();
        });
    }

    @Test
    void detalheMostraOEstoqueESoIsso() {
        Long id = conjuntoComEstoque(3);

        given().when().get("/cliente/jogo-xadrez/" + id)
                .then().statusCode(200)
                .body("estoqueDisponivel", equalTo(3))
                .body("$", not(hasKey("custoProducao")));
    }

    @Test
    void esgotadoApareceComoZero() {
        Long id = conjuntoComEstoque(0);

        given().when().get("/cliente/jogo-xadrez")
                .then().statusCode(200)
                .body("find { it.id == " + id + " }.estoqueDisponivel", equalTo(0))
                .body("estoqueDisponivel", everyItem(greaterThanOrEqualTo(0)));
    }

    @Test
    void jogoInexistenteDevolve404() {
        given().when().get("/cliente/jogo-xadrez/999999")
                .then().statusCode(404);
    }

    @Test
    @TestSecurity(user = "admin@mail.com", roles = "ADMIN")
    void adminPodeZerarOEstoqueMasNaoDeixarNegativo() {
        Long id = conjuntoComEstoque(5);
        JogoXadrez base = QuarkusTransaction.requiringNew().call(() -> {
            JogoXadrez jogo = jogoRepository.findById(id);
            jogo.getKitPeca().getId();
            jogo.getTabuleiro().getId();
            return jogo;
        });
        String corpo = "{\"nome\":\"Conjunto Zerado\",\"preco\":100.0,\"descricao\":\"Teste\",\"estoqueDisponivel\":%d,"
                + "\"kitPecaId\":" + base.getKitPeca().getId() + ",\"tabuleiroId\":" + base.getTabuleiro().getId() + "}";

        given().contentType(ContentType.JSON).body(String.format(corpo, -1))
                .when().post("/admin/jogo-xadrez")
                .then().statusCode(422)
                .body("errors.message", hasItem("O estoque não pode ser negativo"));

        given().contentType(ContentType.JSON).body(String.format(corpo, 0))
                .when().post("/admin/jogo-xadrez")
                .then().statusCode(201)
                .body("estoqueDisponivel", equalTo(0));
    }
}
