package br.unitins.tp1.xadrez.e.comerce.avaliacao;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.when;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;
import jakarta.inject.Inject;

/** /me/avaliacoes com banco real (H2): compra verificada, duplicidade, validação e posse. */
@QuarkusTest
@TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
class MeAvaliacaoResourceTest {

    @Inject
    AvaliacaoDados dados;

    @InjectMock
    JsonWebToken jwt;

    Usuario cliente;
    Long jogo;

    @BeforeEach
    void setUp() {
        cliente = dados.criarUsuario("ana souza");
        logarComo(cliente);
        jogo = dados.criarJogo("Conjunto Avaliável");
    }

    private void logarComo(Usuario usuario) {
        when(jwt.getSubject()).thenReturn(usuario.getKeycloakId());
    }

    private static String corpo(Long jogoId, Object nota, String comentario) {
        String c = comentario == null ? "null" : "\"" + comentario + "\"";
        return "{\"jogoId\": " + jogoId + ", \"nota\": " + nota + ", \"comentario\": " + c + "}";
    }

    private ValidatableResponse postar(String corpo) {
        return given().contentType(ContentType.JSON).body(corpo).when().post("/me/avaliacoes").then();
    }

    private Long avaliar(int nota, String comentario) {
        return postar(corpo(jogo, nota, comentario)).statusCode(201).extract().<Integer>path("id").longValue();
    }

    // --- compra verificada ---

    @Test
    void semPedidoResponde403() {
        postar(corpo(jogo, 5, "Ótimo"))
                .statusCode(403)
                .contentType("application/problem+json")
                .body("detail", equalTo("Só quem recebeu este produto pode avaliá-lo."));
        assertEquals(0, dados.contarAvaliacoes(jogo));
    }

    @Test
    void pedidoNaoEntregueResponde403() {
        for (PedidoStatus status : new PedidoStatus[] { PedidoStatus.AGUARDANDO_PAGAMENTO, PedidoStatus.PAGO,
                PedidoStatus.ENVIADO_PARA_ENTREGA, PedidoStatus.CANCELADO, PedidoStatus.ESTORNADO }) {
            dados.criarPedido(cliente.getId(), jogo, status);
        }
        postar(corpo(jogo, 5, null)).statusCode(403)
                .body("detail", equalTo("Só quem recebeu este produto pode avaliá-lo."));
    }

    @Test
    void pedidoEntregueDeOutroConjuntoNaoVale() {
        dados.criarPedido(cliente.getId(), dados.criarJogo("Outro conjunto"), PedidoStatus.ENTREGUE);
        postar(corpo(jogo, 5, null)).statusCode(403);
    }

    @Test
    void pedidoEntregueDeOutroUsuarioNaoVale() {
        Usuario outro = dados.criarUsuario("Bruno Lima");
        dados.criarPedido(outro.getId(), jogo, PedidoStatus.ENTREGUE);
        postar(corpo(jogo, 5, null)).statusCode(403);
    }

    @Test
    void pedidoEntregueCria201ComComentarioAparado() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);

        postar(corpo(jogo, 4, "   Peças pesadas e bem acabadas.  "))
                .statusCode(201)
                .body("id", notNullValue())
                .body("nota", equalTo(4))
                .body("comentario", equalTo("Peças pesadas e bem acabadas."))
                .body("autor", equalTo("Ana S."))
                .body("dataCadastro", notNullValue());
        assertEquals(1, dados.contarAvaliacoes(jogo));
    }

    @Test
    void comentarioSoComEspacosViraNull() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        Long id = avaliar(5, "     ");
        assertEquals(null, dados.avaliacao(id).getComentario());
    }

    @Test
    void notaInteiraEscritaComDecimalZeroEhAceita() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        postar(corpo(jogo, "3.0", null)).statusCode(201).body("nota", equalTo(3));
    }

    // --- duplicidade ---

    @Test
    void segundaAvaliacaoDoMesmoConjuntoResponde409() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        avaliar(5, null);

        postar(corpo(jogo, 3, "De novo"))
                .statusCode(409)
                .contentType("application/problem+json")
                .body("detail", containsString("já avaliou"));
        assertEquals(1, dados.contarAvaliacoes(jogo));
    }

    // --- validação (422) ---

    @Test
    void notaForaDe1a5Responde422() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        for (Object nota : new Object[] { 0, 6, -1, 10, 4.5 }) {
            postar(corpo(jogo, nota, null))
                    .statusCode(422)
                    .contentType("application/problem+json")
                    .body("errors.field", hasItem("nota"))
                    .body("errors.message", hasItem("A nota deve ser um número inteiro de 1 a 5."));
        }
        assertEquals(0, dados.contarAvaliacoes(jogo));
    }

    @Test
    void notaAusenteResponde422() {
        postar(corpo(jogo, null, "Sem nota")).statusCode(422).body("errors.field", hasItem("nota"));
    }

    @Test
    void comentarioAcimaDe1000CaracteresResponde422() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        postar(corpo(jogo, 5, "a".repeat(1001)))
                .statusCode(422)
                .body("errors.field", hasItem("comentario"))
                .body("errors.message", hasItem("O comentário pode ter até 1000 caracteres."));
    }

    @Test
    void comentarioDe1000CaracteresComEspacosNasPontasEhAceito() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        Long id = avaliar(5, "  " + "a".repeat(1000) + "  ");
        assertEquals(1000, dados.avaliacao(id).getComentario().length());
    }

    @Test
    void conjuntoInexistenteResponde404() {
        postar(corpo(999999L, 5, null)).statusCode(404);
    }

    // --- GET /me/avaliacoes/jogo/{id} ---

    @Test
    void minhaAvaliacaoSemCompra() {
        given().when().get("/me/avaliacoes/jogo/" + jogo).then()
                .statusCode(200)
                .body("podeAvaliar", equalTo(false))
                .body("avaliacao", nullValue());
    }

    @Test
    void minhaAvaliacaoComCompraEAntesEDepoisDeAvaliar() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        given().when().get("/me/avaliacoes/jogo/" + jogo).then()
                .statusCode(200).body("podeAvaliar", equalTo(true)).body("avaliacao", nullValue());

        Long id = avaliar(4, "Bom");

        given().when().get("/me/avaliacoes/jogo/" + jogo).then()
                .statusCode(200)
                .body("podeAvaliar", equalTo(true))
                .body("avaliacao.id", equalTo(id.intValue()))
                .body("avaliacao.nota", equalTo(4));
    }

    // --- editar e excluir só a própria ---

    @Test
    void editaAPropria() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        Long id = avaliar(2, "Chegou riscado");

        given().contentType(ContentType.JSON).body("{\"nota\": 4, \"comentario\": \"  Trocaram rápido.  \"}")
                .when().put("/me/avaliacoes/" + id).then()
                .statusCode(200)
                .body("id", equalTo(id.intValue()))
                .body("nota", equalTo(4))
                .body("comentario", equalTo("Trocaram rápido."))
                .body("dataAtualizacao", notNullValue());

        Avaliacao gravada = dados.avaliacao(id);
        assertEquals(4, gravada.getNota());
        assertEquals("Trocaram rápido.", gravada.getComentario());
    }

    @Test
    void editarComNotaInvalidaResponde422() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        Long id = avaliar(2, null);
        given().contentType(ContentType.JSON).body("{\"nota\": 7}")
                .when().put("/me/avaliacoes/" + id).then()
                .statusCode(422).body("errors.field", hasItem("nota"));
        assertEquals(2, dados.avaliacao(id).getNota());
    }

    @Test
    void naoEditaNemExcluiADeOutroUsuario() {
        Usuario outro = dados.criarUsuario("Bruno Lima");
        dados.criarPedido(outro.getId(), jogo, PedidoStatus.ENTREGUE);
        Long daOutra = dados.criarAvaliacao(outro.getId(), jogo, 5, "Original");

        given().contentType(ContentType.JSON).body("{\"nota\": 1, \"comentario\": \"Sabotagem\"}")
                .when().put("/me/avaliacoes/" + daOutra).then()
                .statusCode(404).body("detail", equalTo("Avaliação não encontrada"));
        given().when().delete("/me/avaliacoes/" + daOutra).then().statusCode(404);

        Avaliacao intacta = dados.avaliacao(daOutra);
        assertNotNull(intacta);
        assertEquals(5, intacta.getNota());
        assertEquals("Original", intacta.getComentario());
    }

    @Test
    void excluiAPropriaEPodeAvaliarDeNovo() {
        dados.criarPedido(cliente.getId(), jogo, PedidoStatus.ENTREGUE);
        Long id = avaliar(3, null);

        given().when().delete("/me/avaliacoes/" + id).then().statusCode(204);
        assertEquals(null, dados.avaliacao(id));

        avaliar(5, "Mudei de ideia");
        assertEquals(1, dados.contarAvaliacoes(jogo));
    }

    @Test
    void clienteNaoAcessaAModeracao() {
        given().when().get("/admin/avaliacoes").then().statusCode(403);
    }
}
