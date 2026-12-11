package br.unitins.tp1.xadrez.e.comerce.avaliacao;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.Fabricante;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.JogoXadrezService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;

/** Rotas públicas: listagem, resumo, privacidade e média/total no DTO do catálogo. */
@QuarkusTest
class AvaliacaoClienteResourceTest {

    @Inject
    AvaliacaoDados dados;

    // Só o catálogo usa o service mockado (conjuntos completos montados em memória);
    // as avaliações vêm do banco real.
    @InjectMock
    JogoXadrezService jogoService;

    Long jogo;

    @BeforeEach
    void setUp() {
        reset(jogoService);
        jogo = dados.criarJogo("Conjunto Resumo");
    }

    // --- resumo: média e distribuição ---

    @Test
    void resumoComMediaEDistribuicao() {
        for (int nota : new int[] { 5, 5, 4, 2 }) {
            dados.avaliacaoDeComprador("Cliente " + nota, jogo, nota);
        }
        given().when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes/resumo").then()
                .statusCode(200)
                .body("media", equalTo(4.0f))
                .body("total", equalTo(4))
                .body("distribuicao", equalTo(Map.of("1", 0, "2", 1, "3", 0, "4", 1, "5", 2)));
    }

    @Test
    void mediaComUmaCasaDecimal() {
        for (int nota : new int[] { 5, 4, 4 }) { // 4,333...
            dados.avaliacaoDeComprador("Cliente", jogo, nota);
        }
        given().when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes/resumo").then()
                .statusCode(200).body("media", equalTo(4.3f)).body("total", equalTo(3));
    }

    @Test
    void resumoSemAvaliacoes() {
        given().when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes/resumo").then()
                .statusCode(200)
                .body("media", nullValue())
                .body("total", equalTo(0))
                .body("distribuicao", equalTo(Map.of("1", 0, "2", 0, "3", 0, "4", 0, "5", 0)));
    }

    @Test
    void conjuntoInexistenteResponde404() {
        given().when().get("/cliente/jogo-xadrez/999999/avaliacoes").then().statusCode(404);
        given().when().get("/cliente/jogo-xadrez/999999/avaliacoes/resumo").then().statusCode(404);
    }

    // --- listagem ---

    @Test
    void listagemPaginadaEOrdenada() {
        dados.avaliacaoDeComprador("Ana Souza", jogo, 3);
        dados.avaliacaoDeComprador("Bruno Lima", jogo, 5);
        dados.avaliacaoDeComprador("Carla Dias", jogo, 1);

        given().queryParam("pageSize", 2).when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then()
                .statusCode(200)
                .body("page", equalTo(0))
                .body("pageSize", equalTo(2))
                .body("totalItems", equalTo(3))
                .body("totalPages", equalTo(2))
                .body("items.autor", contains("Carla D.", "Bruno L.")); // RECENTES: última primeiro

        given().queryParam("ordenacao", "MAIOR_NOTA").when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then()
                .statusCode(200).body("items.nota", contains(5, 3, 1));
        given().queryParam("ordenacao", "MENOR_NOTA").when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then()
                .statusCode(200).body("items.nota", contains(1, 3, 5));
        given().queryParam("page", 1).queryParam("pageSize", 2).when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then()
                .statusCode(200).body("items.autor", contains("Ana S."));
    }

    @Test
    void parametrosInvalidosRespondem400() {
        given().queryParam("ordenacao", "ALEATORIA").when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then()
                .statusCode(400).contentType("application/problem+json");
        given().queryParam("pageSize", 0).when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then().statusCode(400);
        given().queryParam("pageSize", 51).when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then().statusCode(400);
        given().queryParam("page", -1).when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then().statusCode(400);
    }

    // --- privacidade ---

    @Test
    void listagemPublicaNaoExpoeDadosPessoais() {
        Usuario autor = dados.criarUsuario("Ana Maria Souza");
        dados.criarPedido(autor.getId(), jogo, br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus.ENTREGUE);
        dados.criarAvaliacao(autor.getId(), jogo, 5, "Lindo");

        String corpo = given().when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then()
                .statusCode(200)
                .body("items[0].autor", equalTo("Ana S."))
                .body("items[0].keySet()", containsInAnyOrder("id", "nota", "comentario", "autor", "dataCadastro", "dataAtualizacao"))
                .body("items[0]", not(org.hamcrest.Matchers.hasKey("usuario")))
                .extract().asString();

        assertFalse(corpo.contains(autor.getEmail()), "e-mail exposto");
        assertFalse(corpo.contains(autor.getKeycloakId()), "id do Keycloak exposto");
        assertFalse(corpo.contains("Souza"), "sobrenome completo exposto");
        assertFalse(corpo.contains("\"usuarioId\""), "id do usuário exposto");
    }

    @Test
    void nomeQueEhEmailNaoVazaNaListagem() {
        Usuario autor = dados.criarUsuario("ana.souza@exemplo.com");
        dados.criarAvaliacao(autor.getId(), jogo, 4, null);
        String corpo = given().when().get("/cliente/jogo-xadrez/" + jogo + "/avaliacoes").then()
                .statusCode(200).body("items[0].autor", equalTo("Cliente")).extract().asString();
        assertFalse(corpo.contains("exemplo.com"));
    }

    // --- média e total no DTO do catálogo ---

    @Test
    void catalogoTrazMediaETotal() {
        Long semAvaliacao = dados.criarJogo("Conjunto Sem Avaliação");
        for (int nota : new int[] { 5, 4 }) {
            dados.avaliacaoDeComprador("Cliente", jogo, nota);
        }
        when(jogoService.findAll()).thenReturn(List.of(completo(jogo), completo(semAvaliacao)));

        given().when().get("/cliente/jogo-xadrez").then()
                .statusCode(200)
                .body("find { it.id == " + jogo + " }.mediaAvaliacoes", equalTo(4.5f))
                .body("find { it.id == " + jogo + " }.totalAvaliacoes", equalTo(2))
                .body("find { it.id == " + semAvaliacao + " }.mediaAvaliacoes", nullValue())
                .body("find { it.id == " + semAvaliacao + " }.totalAvaliacoes", equalTo(0));
    }

    @Test
    void detalheTrazMediaETotal() {
        for (int nota : new int[] { 5, 5, 4 }) { // 4,666... → 4,7
            dados.avaliacaoDeComprador("Cliente", jogo, nota);
        }
        when(jogoService.findById(jogo)).thenReturn(completo(jogo));

        given().when().get("/cliente/jogo-xadrez/" + jogo).then()
                .statusCode(200)
                .body("mediaAvaliacoes", equalTo(4.7f))
                .body("totalAvaliacoes", equalTo(3));
        assertEquals(3, dados.contarAvaliacoes(jogo));
    }

    /** Conjunto com kit e tabuleiro em memória (o mapper do catálogo exige os dois). */
    private static JogoXadrez completo(Long id) {
        Fabricante fabricante = new Fabricante();
        fabricante.setId(1L);
        fabricante.setNome("Fab");
        KitPeca kit = new KitPeca();
        kit.setId(1L);
        kit.setFabricante(fabricante);
        kit.setItens(List.of());
        Tabuleiro tabuleiro = new Tabuleiro();
        tabuleiro.setId(1L);
        tabuleiro.setTamanho("40x40");
        JogoXadrez jogo = new JogoXadrez();
        jogo.setId(id);
        jogo.setNome("Conjunto " + id);
        jogo.setPreco(250.0);
        jogo.setKitPeca(kit);
        jogo.setTabuleiro(tabuleiro);
        return jogo;
    }
}
