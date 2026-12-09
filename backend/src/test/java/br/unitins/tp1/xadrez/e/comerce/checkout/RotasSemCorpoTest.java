package br.unitins.tp1.xadrez.e.comerce.checkout;

import static br.unitins.tp1.xadrez.e.comerce.checkout.MePedidoPreviaResourceTest.corpo;
import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.util.UUID;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;

/** Rotas POST sem corpo não exigem Content-Type (nem recusam um que não seja JSON). */
@QuarkusTest
@TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
class RotasSemCorpoTest {

    @Inject
    CheckoutDados dados;

    @InjectMock
    JsonWebToken jwt;

    Long enderecoId;

    @BeforeEach
    void setUp() {
        String kc = "kc-sem-corpo-" + UUID.randomUUID();
        Usuario cliente = dados.criarCliente(kc, true);
        when(jwt.getSubject()).thenReturn(kc);
        enderecoId = dados.primeiroEndereco(cliente.getId());
    }

    private long novoPedido(Long jogo) {
        return given().contentType(ContentType.JSON).body(corpo(enderecoId, null, new long[] { jogo, 1 }))
                .when().post("/me/pedidos")
                .then().statusCode(201).extract().<Integer>path("id");
    }

    @Test
    void cancelarSemContentType() throws Exception {
        Long jogo = dados.criarJogo("Jogo Sem Header", 100, 3);
        long pedido = novoPedido(jogo);

        assertEquals(204, SemCorpo.post("/me/pedidos/" + pedido + "/cancelar", null));
        assertEquals(PedidoStatus.CANCELADO, dados.statusPedido(pedido));
        assertEquals(3, dados.estoque(jogo));
    }

    @Test
    void cancelarComContentTypeQueNaoEhJsonTambemFunciona() throws Exception {
        long pedido = novoPedido(dados.criarJogo("Jogo Text Plain", 100, 3));

        assertEquals(204, SemCorpo.post("/me/pedidos/" + pedido + "/cancelar", "text/plain"));
    }

    @Test
    void cancelarPedidoInexistenteContinua404() throws Exception {
        assertEquals(404, SemCorpo.post("/me/pedidos/999999/cancelar", null));
    }

    @Test
    void adicionarNaListaDeDesejosSemContentType() throws Exception {
        assertEquals(201, SemCorpo.post("/me/lista-desejos/" + dados.criarJogo("Jogo Desejo", 100, 1), null));
        assertEquals(201, SemCorpo.post("/me/lista-desejos/" + dados.criarJogo("Jogo Desejo 2", 100, 1), "text/plain"));
    }

    @Test
    void rotasComCorpoContinuamExigindoJson() throws Exception {
        assertEquals(415, SemCorpo.post("/me/pedidos", "text/plain"));
        assertEquals(415, SemCorpo.post("/me/pedidos/previa", "text/plain"));
    }
}
