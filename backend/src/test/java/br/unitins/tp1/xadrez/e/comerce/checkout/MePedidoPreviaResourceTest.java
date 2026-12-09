package br.unitins.tp1.xadrez.e.comerce.checkout;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import io.restassured.path.json.JsonPath;
import jakarta.inject.Inject;

/** POST /me/pedidos/previa com banco real. */
@QuarkusTest
class MePedidoPreviaResourceTest {

    private static final String URL = "/me/pedidos/previa";

    @Inject
    CheckoutDados dados;

    @InjectMock
    JsonWebToken jwt;

    Usuario cliente;
    Long enderecoId;
    Long jogoA;
    Long jogoB;

    @BeforeEach
    void setUp() {
        cliente = logar(true);
        enderecoId = dados.primeiroEndereco(cliente.getId());
        jogoA = dados.criarJogo("Jogo Clássico Madeira", 449.90, 10);
        jogoB = dados.criarJogo("Jogo Básico", 299.90, 10);
    }

    private Usuario logar(boolean completo) {
        String kc = "kc-previa-" + UUID.randomUUID();
        Usuario usuario = dados.criarCliente(kc, completo);
        when(jwt.getSubject()).thenReturn(kc);
        return usuario;
    }

    static String corpo(Long enderecoId, String cupom, long[]... itens) {
        StringBuilder json = new StringBuilder("{\"items\":[");
        for (int i = 0; i < itens.length; i++) {
            json.append(i > 0 ? "," : "")
                    .append("{\"jogoId\":").append(itens[i][0]).append(",\"quantidade\":").append(itens[i][1]).append("}");
        }
        json.append("],\"enderecoId\":").append(enderecoId)
                .append(",\"cupomCodigo\":").append(cupom == null ? "null" : "\"" + cupom + "\"").append("}");
        return json.toString();
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void caminhoFelizDevolveValoresSemPendencias() {
        String cupom = dados.cupomValido(TipoCupomDesconto.PERCENTUAL, "10");

        given().contentType(ContentType.JSON)
                .body(corpo(enderecoId, cupom, new long[] { jogoA, 2 }, new long[] { jogoB, 1 }))
                .when().post(URL)
                .then().statusCode(200)
                .body("items.size()", equalTo(2))
                .body("items[0].jogoId", equalTo(jogoA.intValue()))
                .body("items[0].jogoNome", equalTo("Jogo Clássico Madeira"))
                .body("items[0].quantidade", equalTo(2))
                .body("items[0].precoUnitario", equalTo(449.90f))
                .body("items[0].totalItem", equalTo(899.80f))
                .body("items[0].estoqueDisponivel", equalTo(10))
                .body("items[0].imagemUrl", nullValue())
                // subtotal 1199.70; desconto 10% = 119.97; frete 20; taxas 5% = 59.99 (59.985 arredondado)
                .body("subtotal", equalTo(1199.70f))
                .body("desconto", equalTo(119.97f))
                .body("frete", equalTo(20.00f))
                .body("taxas", equalTo(59.99f))
                .body("valorTotal", equalTo(1159.72f))
                .body("cupom.codigo", equalTo(cupom))
                .body("cupom.desconto", equalTo(119.97f))
                .body("cadastroCompleto", equalTo(true))
                .body("pendencias", empty());
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void semCupomOCampoCupomVemNulo() {
        given().contentType(ContentType.JSON).body(corpo(enderecoId, null, new long[] { jogoB, 1 }))
                .when().post(URL)
                .then().statusCode(200)
                .body("cupom", nullValue())
                .body("desconto", equalTo(0.0f));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cadastroIncompletoESemEnderecoViramPendencias() {
        logar(false);

        given().contentType(ContentType.JSON).body(corpo(null, null, new long[] { jogoA, 1 }))
                .when().post(URL)
                .then().statusCode(200)
                .body("cadastroCompleto", equalTo(false))
                .body("pendencias", contains(
                        "Complete nome, CPF e telefone em Minha conta.",
                        "Cadastre um endereço de entrega."));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void comEnderecoCadastradoMasNaoEscolhido() {
        given().contentType(ContentType.JSON).body(corpo(null, null, new long[] { jogoA, 1 }))
                .when().post(URL)
                .then().statusCode(200)
                .body("pendencias", contains("Escolha o endereço de entrega."));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void estoqueInsuficienteViraPendenciaSomandoLinhasDoMesmoJogo() {
        Long ultimas = dados.criarJogo("Jogo Últimas", 100, 2);
        Long esgotado = dados.criarJogo("Jogo Esgotado", 100, 0);

        given().contentType(ContentType.JSON)
                .body(corpo(enderecoId, null, new long[] { ultimas, 2 }, new long[] { ultimas, 1 }, new long[] { esgotado, 1 }))
                .when().post(URL)
                .then().statusCode(200)
                .body("subtotal", equalTo(400.0f))
                .body("pendencias", contains("Jogo Últimas: só restam 2 unidades.", "Jogo Esgotado: esgotado."));
    }

    @Test
    void semTokenDevolve401() {
        given().contentType(ContentType.JSON).body(corpo(null, null, new long[] { 1, 1 }))
                .when().post(URL)
                .then().statusCode(401);
    }

    @Test
    @TestSecurity(user = "admin@mail.com", roles = "ADMIN")
    void roleErradaDevolve403() {
        given().contentType(ContentType.JSON).body(corpo(null, null, new long[] { 1, 1 }))
                .when().post(URL)
                .then().statusCode(403);
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void corpoInvalidoDevolveErrosPorCampo() {
        given().contentType(ContentType.JSON).body("{\"items\":[]}")
                .when().post(URL)
                .then().statusCode(422)
                .contentType("application/problem+json")
                .body("errors.field", hasItem("items"));

        given().contentType(ContentType.JSON).body("{\"items\":[{\"jogoId\":null,\"quantidade\":0}]}")
                .when().post(URL)
                .then().statusCode(422)
                .body("errors.field", hasItems("jogoId", "quantidade"));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void jogoInexistenteDevolve404() {
        given().contentType(ContentType.JSON).body(corpo(null, null, new long[] { 999_999, 1 }))
                .when().post(URL)
                .then().statusCode(404)
                .body("detail", equalTo("Jogo não encontrado"));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void enderecoInexistenteDevolve404() {
        given().contentType(ContentType.JSON).body(corpo(999_999L, null, new long[] { jogoA, 1 }))
                .when().post(URL)
                .then().statusCode(404)
                .body("detail", equalTo("Endereço não encontrado"));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void enderecoDeOutroClienteDevolve400() {
        Usuario outro = dados.criarCliente("kc-outro-" + UUID.randomUUID(), true);
        Long enderecoDoOutro = dados.primeiroEndereco(outro.getId());

        given().contentType(ContentType.JSON).body(corpo(enderecoDoOutro, null, new long[] { jogoA, 1 }))
                .when().post(URL)
                .then().statusCode(400)
                .body("detail", equalTo("Endereço não pertence a este usuário"));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void cupomInexistenteEInvalidoNaoPassamCalados() {
        given().contentType(ContentType.JSON).body(corpo(enderecoId, "NAO-EXISTE", new long[] { jogoA, 1 }))
                .when().post(URL)
                .then().statusCode(404)
                .body("detail", equalTo("Cupom não encontrado."));

        String inativo = dados.criarCupom(TipoCupomDesconto.FIXO, "5", false, null, null, 0, false);
        given().contentType(ContentType.JSON).body(corpo(enderecoId, inativo, new long[] { jogoA, 1 }))
                .when().post(URL)
                .then().statusCode(400)
                .body("detail", equalTo("Cupom inativo"));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void previaNaoGravaNada() {
        String cupom = dados.cupomValido(TipoCupomDesconto.FIXO, "15");
        CheckoutDados.Retrato antes = dados.estado(jogoA, cupom);
        long pedidosDoCliente = dados.pedidosDoUsuario(cliente.getId());

        for (int i = 0; i < 3; i++) {
            given().contentType(ContentType.JSON).body(corpo(enderecoId, cupom, new long[] { jogoA, 3 }))
                    .when().post(URL)
                    .then().statusCode(200);
        }

        assertEquals(antes, dados.estado(jogoA, cupom));
        assertEquals(pedidosDoCliente, dados.pedidosDoUsuario(cliente.getId()));
    }

    @Test
    @TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
    void previaEPedidoRealComOMesmoCorpoDaoOsMesmosValores() {
        String cupom = dados.cupomValido(TipoCupomDesconto.PERCENTUAL, "12.5");
        String corpo = corpo(enderecoId, cupom, new long[] { jogoA, 1 }, new long[] { jogoB, 3 });

        JsonPath previa = given().contentType(ContentType.JSON).body(corpo)
                .when().post(URL)
                .then().statusCode(200).extract().jsonPath();

        JsonPath pedido = given().contentType(ContentType.JSON).body(corpo)
                .when().post("/me/pedidos")
                .then().statusCode(201).extract().jsonPath();

        for (String campo : List.of("subtotal", "desconto", "frete", "taxas", "valorTotal")) {
            assertEquals(previa.getString(campo), pedido.getString(campo), campo);
        }
        List<Map<String, Object>> itensPrevia = previa.getList("items");
        List<Map<String, Object>> itensPedido = pedido.getList("items");
        assertEquals(itensPrevia.size(), itensPedido.size());
        for (int i = 0; i < itensPrevia.size(); i++) {
            for (String campo : List.of("jogoId", "jogoNome", "quantidade", "precoUnitario", "totalItem", "imagemUrl")) {
                assertEquals(String.valueOf(itensPrevia.get(i).get(campo)), String.valueOf(itensPedido.get(i).get(campo)),
                        "items[" + i + "]." + campo);
            }
        }
    }
}
