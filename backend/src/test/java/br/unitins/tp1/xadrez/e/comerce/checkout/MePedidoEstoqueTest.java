package br.unitins.tp1.xadrez.e.comerce.checkout;

import static br.unitins.tp1.xadrez.e.comerce.checkout.MePedidoPreviaResourceTest.corpo;
import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.time.LocalDateTime;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.eclipse.microprofile.jwt.JsonWebToken;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO;
import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import br.unitins.tp1.xadrez.e.comerce.service.PedidoService;
import br.unitins.tp1.xadrez.e.comerce.service.PedidoEmailOutboxService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;

/** Modelo de estoque e regras novas do POST /me/pedidos, com banco real. */
@QuarkusTest
@TestSecurity(user = "cliente@mail.com", roles = "CLIENTE")
class MePedidoEstoqueTest {

    @Inject
    CheckoutDados dados;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    PedidoService pedidoService;

    @Inject
    PedidoEmailOutboxService pedidoEmailOutboxService;

    @InjectMock
    JsonWebToken jwt;

    Usuario cliente;
    Long enderecoId;

    @BeforeEach
    void setUp() {
        String kc = "kc-estoque-" + UUID.randomUUID();
        cliente = dados.criarCliente(kc, true);
        when(jwt.getSubject()).thenReturn(kc);
        enderecoId = dados.primeiroEndereco(cliente.getId());
    }

    private int criarPedido(String corpo) {
        return given().contentType(ContentType.JSON).body(corpo)
                .when().post("/me/pedidos")
                .then().statusCode(201).extract().path("id");
    }

    @Test
    void pedidoBaixaOEstoqueSomandoLinhasDoMesmoJogo() {
        Long jogo = dados.criarJogo("Jogo Baixa", 100, 5);

        long pedidoId = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }, new long[] { jogo, 2 }));

        assertEquals(2, dados.estoque(jogo));
        assertEquals(1, pedidoEmailOutboxService.contarPorPedidoETipo(
                pedidoId, EventoPedidoEmailTipo.PEDIDO_CRIADO));
    }

    @Test
    void envioEEntregaRegistramEventosNoOutbox() {
        Long jogo = dados.criarJogo("Jogo E-mail Status", 100, 5);
        long pedidoId = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }));

        pagamentoService.processarPagamento(pedidoId, new PagamentoPixDTO());
        pagamentoService.simularConfirmacao(pedidoId);
        pedidoService.simularEnvio(pedidoId);
        pedidoService.simularEntrega(pedidoId);

        assertEquals(1, pedidoEmailOutboxService.contarPorPedidoETipo(
                pedidoId, EventoPedidoEmailTipo.PEDIDO_ENVIADO));
        assertEquals(1, pedidoEmailOutboxService.contarPorPedidoETipo(
                pedidoId, EventoPedidoEmailTipo.PEDIDO_ENTREGUE));
    }

    @Test
    void quantidadeMaiorQueOEstoqueDevolve400ComAMensagemDaPrevia() {
        Long jogo = dados.criarJogo("Jogo Clássico Madeira", 100, 2);
        Long outro = dados.criarJogo("Jogo Sobra", 100, 10);
        String corpo = corpo(enderecoId, null, new long[] { outro, 1 }, new long[] { jogo, 3 });
        CheckoutDados.Retrato antes = dados.estado(outro, null);

        String pendencia = given().contentType(ContentType.JSON).body(corpo)
                .when().post("/me/pedidos/previa")
                .then().statusCode(200).extract().path("pendencias[0]");

        given().contentType(ContentType.JSON).body(corpo)
                .when().post("/me/pedidos")
                .then().statusCode(400)
                .contentType("application/problem+json")
                .body("detail", equalTo("Jogo Clássico Madeira: só restam 2 unidades."));

        assertEquals("Jogo Clássico Madeira: só restam 2 unidades.", pendencia);
        // Nada ficou pela metade: nem pedido, nem a baixa do outro jogo.
        assertEquals(antes, dados.estado(outro, null));
        assertEquals(2, dados.estoque(jogo));
    }

    @Test
    void semEnderecoDevolve400() {
        Long jogo = dados.criarJogo("Jogo Endereço", 100, 5);
        long antes = dados.pedidosDoUsuario(cliente.getId());

        given().contentType(ContentType.JSON).body(corpo(null, null, new long[] { jogo, 1 }))
                .when().post("/me/pedidos")
                .then().statusCode(400)
                .body("detail", equalTo("Escolha o endereço de entrega."));

        assertEquals(antes, dados.pedidosDoUsuario(cliente.getId()));
        assertEquals(5, dados.estoque(jogo));
    }

    @Test
    void cupomInexistenteDevolve404ENaoCriaPedido() {
        Long jogo = dados.criarJogo("Jogo Cupom 404", 100, 5);
        long antes = dados.pedidosDoUsuario(cliente.getId());

        given().contentType(ContentType.JSON).body(corpo(enderecoId, "NAO-EXISTE", new long[] { jogo, 1 }))
                .when().post("/me/pedidos")
                .then().statusCode(404)
                .body("detail", equalTo("Cupom não encontrado."));

        assertEquals(antes, dados.pedidosDoUsuario(cliente.getId()));
        assertEquals(5, dados.estoque(jogo));
    }

    @Test
    void pedidoNaoContaUsoDoCupomAntesDoPagamento() {
        Long jogo = dados.criarJogo("Jogo Uso Cupom", 100, 5);
        String cupom = dados.cupomValido(TipoCupomDesconto.FIXO, "10");

        criarPedido(corpo(enderecoId, cupom, new long[] { jogo, 1 }));

        assertEquals(0, dados.usosCupom(cupom));
    }

    @Test
    void cancelarAntesDoPagamentoDevolveOEstoqueUmaVez() throws Exception {
        Long jogo = dados.criarJogo("Jogo Cancela", 100, 5);
        int pedido = criarPedido(corpo(enderecoId, null, new long[] { jogo, 2 }));
        assertEquals(3, dados.estoque(jogo));

        assertEquals(204, SemCorpo.post("/me/pedidos/" + pedido + "/cancelar", null));
        assertEquals(5, dados.estoque(jogo));
        assertEquals(PedidoStatus.CANCELADO, dados.statusPedido((long) pedido));

        // Cancelar de novo é recusado e não devolve outra vez.
        assertEquals(400, SemCorpo.post("/me/pedidos/" + pedido + "/cancelar", null));
        assertEquals(5, dados.estoque(jogo));
    }

    @Test
    void expiraPedidoAoCompletar72HorasEDevolveEstoqueUmaVez() {
        Long jogo = dados.criarJogo("Jogo Expirado", 100, 5);
        long pedido = criarPedido(corpo(enderecoId, null, new long[] { jogo, 2 }));
        LocalDateTime agora = LocalDateTime.now();
        dados.definirDataCadastroPedido(pedido, agora.minusHours(72).minusSeconds(1));

        assertEquals(3, dados.estoque(jogo));
        pedidoService.expirarPedidosNaoPagos(agora);
        assertEquals(PedidoStatus.CANCELADO, dados.statusPedido(pedido));
        assertEquals(5, dados.estoque(jogo));

        pedidoService.expirarPedidosNaoPagos(agora);
        assertEquals(5, dados.estoque(jogo));
    }

    @Test
    void naoExpiraPedidoAntesDeCompletar72Horas() {
        Long jogo = dados.criarJogo("Jogo Ainda no Prazo", 100, 5);
        long pedido = criarPedido(corpo(enderecoId, null, new long[] { jogo, 2 }));
        LocalDateTime agora = LocalDateTime.now();
        dados.definirDataCadastroPedido(pedido, agora.minusHours(72).plusSeconds(1));

        assertEquals(0, pedidoService.expirarPedidosNaoPagos(agora));
        assertEquals(PedidoStatus.AGUARDANDO_PAGAMENTO, dados.statusPedido(pedido));
        assertEquals(3, dados.estoque(jogo));
    }

    @Test
    void expiraPedidosPendentesERecusadosMasPreservaPedidoPago() {
        Long jogo = dados.criarJogo("Jogo Tipos de Pagamento", 100, 5);
        long pendente = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }));
        long recusado = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }));
        long pago = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }));

        pagamentoService.processarPagamento(pendente, new PagamentoPixDTO());
        pagamentoService.processarPagamento(recusado, new PagamentoPixDTO());
        pagamentoService.simularRecusa(recusado);
        pagamentoService.processarPagamento(pago, new PagamentoPixDTO());
        pagamentoService.simularConfirmacao(pago);

        LocalDateTime agora = LocalDateTime.now();
        LocalDateTime criado = agora.minusHours(72).minusSeconds(1);
        dados.definirDataCadastroPedido(pendente, criado);
        dados.definirDataCadastroPedido(recusado, criado);
        dados.definirDataCadastroPedido(pago, criado);

        assertEquals(2, pedidoService.expirarPedidosNaoPagos(agora));
        assertEquals(PedidoStatus.CANCELADO, dados.statusPedido(pendente));
        assertEquals(PedidoStatus.CANCELADO, dados.statusPedido(recusado));
        assertEquals(PedidoStatus.PAGO, dados.statusPedido(pago));
        assertEquals(4, dados.estoque(jogo));
    }

    @Test
    void estornoDePedidoPagoDevolveUmaVez() {
        Long jogo = dados.criarJogo("Jogo Estorno", 100, 5);
        long pedido = criarPedido(corpo(enderecoId, null, new long[] { jogo, 2 }));
        pagamentoService.processarPagamento(pedido, new PagamentoPixDTO());
        pagamentoService.simularConfirmacao(pedido);
        assertEquals(3, dados.estoque(jogo));

        pagamentoService.simularEstorno(pedido);
        assertEquals(5, dados.estoque(jogo));
        assertEquals(PedidoStatus.ESTORNADO, dados.statusPedido(pedido));

        pagamentoService.simularEstorno(pedido);
        assertEquals(5, dados.estoque(jogo));
    }

    @Test
    void clienteCancelandoPedidoPagoEstornaEDevolve() throws Exception {
        Long jogo = dados.criarJogo("Jogo Cancela Pago", 100, 5);
        long pedido = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }));
        pagamentoService.processarPagamento(pedido, new PagamentoPixDTO());
        pagamentoService.simularConfirmacao(pedido);

        assertEquals(204, SemCorpo.post("/me/pedidos/" + pedido + "/cancelar", null));

        assertEquals(PedidoStatus.ESTORNADO, dados.statusPedido(pedido));
        assertEquals(5, dados.estoque(jogo));
    }

    @Test
    void estornoDePedidoJaEnviadoNaoDevolve() {
        Long jogo = dados.criarJogo("Jogo Enviado", 100, 5);
        long pedido = criarPedido(corpo(enderecoId, null, new long[] { jogo, 2 }));
        pagamentoService.processarPagamento(pedido, new PagamentoPixDTO());
        pagamentoService.simularConfirmacao(pedido);
        pedidoService.simularEnvio(pedido);

        pagamentoService.simularEstorno(pedido);

        assertEquals(3, dados.estoque(jogo));
    }

    @Test
    void pagamentoAprovadoOuRecusadoNaoMexeNoEstoque() {
        Long jogo = dados.criarJogo("Jogo Pagamento", 100, 5);
        long recusado = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }));
        long aprovado = criarPedido(corpo(enderecoId, null, new long[] { jogo, 1 }));
        pagamentoService.processarPagamento(recusado, new PagamentoPixDTO());
        pagamentoService.simularRecusa(recusado);
        pagamentoService.processarPagamento(aprovado, new PagamentoPixDTO());
        pagamentoService.simularConfirmacao(aprovado);

        assertEquals(3, dados.estoque(jogo));
    }

    @Test
    void duasComprasSimultaneasNaoVendemAMesmaUnidade() throws Exception {
        Long jogo = dados.criarJogo("Jogo Disputado", 100, 1);
        String corpo = corpo(enderecoId, null, new long[] { jogo, 1 });
        int tentativas = 4;

        ExecutorService pool = Executors.newFixedThreadPool(tentativas);
        CountDownLatch largada = new CountDownLatch(1);
        List<Future<Integer>> respostas = new ArrayList<>();
        for (int i = 0; i < tentativas; i++) {
            respostas.add(pool.submit(() -> {
                largada.await();
                return given().contentType(ContentType.JSON).body(corpo)
                        .when().post("/me/pedidos")
                        .then().extract().statusCode();
            }));
        }
        largada.countDown();
        int vendidos = 0;
        for (Future<Integer> resposta : respostas) {
            if (resposta.get() == 201) {
                vendidos++;
            }
        }
        pool.shutdown();

        assertTrue(vendidos <= 1, "vendeu " + vendidos + " unidades de um estoque de 1");
        assertEquals(1 - vendidos, dados.estoque(jogo));
        assertEquals(vendidos, dados.pedidosDoUsuario(cliente.getId()));
    }
}
