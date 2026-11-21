package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.Fabricante;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Material;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.service.ArmazenamentoService;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

/**
 * Regras G6 (exclusão de imagem e de dono) e G8 (imagens nas respostas),
 * de ponta a ponta com banco H2 real e storage mockado (nada fala com o Garage).
 */
@QuarkusTest
@TestSecurity(user = "admin", roles = "ADMIN")
class ImagemRegrasTest {

    @InjectMock
    ArmazenamentoService armazenamento;

    @Inject
    EntityManager em;

    @BeforeEach
    void limpar() {
        reset(armazenamento);
        QuarkusTransaction.requiringNew().run(() -> {
            // Os pedido_item deste teste não têm pedido (o seed de teste não tem pedidos).
            em.createNativeQuery("delete from pedido_item where pedido_id is null").executeUpdate();
            em.createNativeQuery("update usuario set id_foto = null").executeUpdate();
            for (String tabela : new String[] { "tabuleiro_imagem", "kit_peca_imagem", "relogio_imagem",
                    "jogo_xadrez_imagem" }) {
                em.createNativeQuery("delete from " + tabela).executeUpdate();
            }
            em.createNativeQuery("delete from imagem").executeUpdate();
        });
    }

    // ------------------------------------------------ G6: imagem usada em pedido

    @Test
    void excluirImagemUsadaEmPedidoSoDesativaEPromoveAProxima() throws IOException {
        int foto1 = enviarOk("/admin/tabuleiro/1/imagens");
        int foto2 = enviarOk("/admin/tabuleiro/1/imagens");
        itemDePedidoComImagem(foto1);

        given().when().delete("/admin/tabuleiro/1/imagens/" + foto1).then().statusCode(204);

        // Continua no Garage e no banco, só desativada.
        verify(armazenamento, never()).excluir(anyString());
        Imagem desativada = buscarImagem(foto1);
        assertNotNull(desativada);
        assertFalse(desativada.isAtiva());
        assertFalse(desativada.isPrincipal());

        // Sai da listagem e da galeria; a próxima ativa vira principal.
        given().when().get("/admin/tabuleiro/1/imagens").then().statusCode(200)
                .body("id", contains(foto2))
                .body("[0].principal", equalTo(true));
        given().when().get("/cliente/jogo-xadrez/1").then().statusCode(200)
                .body("galeria.id", contains(foto2))
                .body("imagemPrincipalUrl", equalTo("/imagens/" + foto2));

        // E continua abrindo na rota pública (pedido antigo mostra a foto).
        when(armazenamento.buscar(anyString())).thenReturn(new byte[] { 1, 2, 3 });
        given().when().get("/imagens/" + foto1).then().statusCode(200);
    }

    @Test
    void excluirImagemSemPedidoApagaDoBancoEDoStorage() throws IOException {
        int foto = enviarOk("/admin/kit-peca/1/imagens");
        String chave = buscarImagem(foto).getChave();

        given().when().delete("/admin/kit-peca/1/imagens/" + foto).then().statusCode(204);

        verify(armazenamento).excluir(chave);
        assertNull(buscarImagem(foto));
    }

    // ------------------------------------------------ G6: dono em uso -> 409

    @Test
    void excluirComponenteUsadoPorConjuntoDevolve409() throws IOException {
        int foto = enviarOk("/admin/tabuleiro/1/imagens");

        given().when().delete("/admin/tabuleiro/1").then()
                .statusCode(409)
                .contentType(startsWith("application/problem+json"))
                .body("status", equalTo(409))
                .body("detail", containsString("tabuleiro"))
                .body("detail", containsString("conjunto"));
        given().when().delete("/admin/kit-peca/1").then()
                .statusCode(409)
                .contentType(startsWith("application/problem+json"))
                .body("detail", containsString("kit de peças"));
        given().when().delete("/admin/relogio/1").then()
                .statusCode(409)
                .contentType(startsWith("application/problem+json"))
                .body("detail", containsString("relógio"));

        // Nada foi removido.
        verify(armazenamento, never()).excluir(anyString());
        assertNotNull(buscarImagem(foto));
        given().when().get("/admin/tabuleiro/1").then().statusCode(200);
    }

    @Test
    void excluirConjuntoVendidoEmPedidoDevolve409() {
        long jogoId = QuarkusTransaction.requiringNew().call(() -> {
            JogoXadrez jogo = em.find(JogoXadrez.class, 3L);
            PedidoItem item = new PedidoItem();
            item.setJogo(jogo);
            item.setQuantidade(1);
            item.setPrecoUnitario(BigDecimal.TEN);
            em.persist(item);
            return jogo.getId();
        });

        given().when().delete("/admin/jogo-xadrez/" + jogoId).then()
                .statusCode(409)
                .contentType(startsWith("application/problem+json"))
                .body("detail", containsString("pedido"));
        given().when().get("/admin/jogo-xadrez/" + jogoId).then().statusCode(200);
    }

    // ------------------------------------------------ G6: dono sem uso -> limpa imagens

    @Test
    void excluirTabuleiroSemUsoRemoveImagensEMantemAsDePedido() throws IOException {
        long tabuleiroId = novoTabuleiro();
        int livre = enviarOk("/admin/tabuleiro/" + tabuleiroId + "/imagens");
        int emPedido = enviarOk("/admin/tabuleiro/" + tabuleiroId + "/imagens");
        String chaveLivre = buscarImagem(livre).getChave();
        itemDePedidoComImagem(emPedido);

        given().when().delete("/admin/tabuleiro/" + tabuleiroId).then().statusCode(204);

        assertNull(buscarImagem(livre));
        verify(armazenamento).excluir(chaveLivre);
        verify(armazenamento, never()).excluir(buscarImagem(emPedido).getChave());
        assertFalse(buscarImagem(emPedido).isAtiva());
        assertEquals(0L, contar("select count(*) from tabuleiro_imagem"));
        given().when().get("/admin/tabuleiro/" + tabuleiroId).then().statusCode(404);
    }

    @Test
    void excluirKitRelogioEConjuntoSemUsoRemoveAsImagens() throws IOException {
        long[] ids = QuarkusTransaction.requiringNew().call(() -> {
            Fabricante fabricante = em.find(Fabricante.class, 1L);
            KitPeca kit = new KitPeca();
            kit.setCustoProducao(BigDecimal.ONE);
            kit.setFabricante(fabricante);
            em.persist(kit);
            // O seed grava relógios com id explícito e o H2 não avança a sequence: id fixo aqui.
            long relogioId = 9001L;
            em.createNativeQuery("insert into relogio (id, modelo, custo_producao, id_fabricante)"
                    + " values (?1, 'Relógio de teste', 1.00, 1)").setParameter(1, relogioId).executeUpdate();
            em.createNativeQuery("insert into relogio_analogico (id) values (?1)").setParameter(1, relogioId)
                    .executeUpdate();
            JogoXadrez jogo = new JogoXadrez();
            jogo.setNome("Conjunto descartável");
            jogo.setKitPeca(em.find(KitPeca.class, 1L));
            jogo.setTabuleiro(em.find(Tabuleiro.class, 1L));
            em.persist(jogo);
            return new long[] { kit.getId(), relogioId, jogo.getId() };
        });
        int fotoKit = enviarOk("/admin/kit-peca/" + ids[0] + "/imagens");
        int fotoRelogio = enviarOk("/admin/relogio/" + ids[1] + "/imagens");
        int fotoJogo = enviarOk("/admin/jogo-xadrez/" + ids[2] + "/imagens");
        String[] chaves = { buscarImagem(fotoKit).getChave(), buscarImagem(fotoRelogio).getChave(),
                buscarImagem(fotoJogo).getChave() };

        given().when().delete("/admin/kit-peca/" + ids[0]).then().statusCode(204);
        given().when().delete("/admin/relogio/" + ids[1]).then().statusCode(204);
        given().when().delete("/admin/jogo-xadrez/" + ids[2]).then().statusCode(204);

        for (String chave : chaves) {
            verify(armazenamento).excluir(chave);
        }
        assertEquals(0L, contar("select count(*) from imagem"));
    }

    @Test
    void falhaNoStorageDepoisDoCommitNaoDesfazAExclusao() throws IOException {
        long tabuleiroId = novoTabuleiro();
        int foto = enviarOk("/admin/tabuleiro/" + tabuleiroId + "/imagens");
        org.mockito.Mockito.doThrow(new RuntimeException("Garage fora")).when(armazenamento).excluir(anyString());

        given().when().delete("/admin/tabuleiro/" + tabuleiroId).then().statusCode(204);

        assertNull(buscarImagem(foto));
    }

    // ------------------------------------------------ G8: imagens nas respostas

    @Test
    void componentesTrazemSoAsImagensAtivasEmOrdemNoAdminENoCliente() throws IOException {
        int t1 = enviarOk("/admin/tabuleiro/2/imagens");
        int t2 = enviarOk("/admin/tabuleiro/2/imagens");
        int k1 = enviarOk("/admin/kit-peca/2/imagens");
        int r1 = enviarOk("/admin/relogio/2/imagens");
        given().when().delete("/admin/tabuleiro/2/imagens/" + t1).then().statusCode(204);
        int t3 = enviarOk("/admin/tabuleiro/2/imagens");

        for (String rota : new String[] { "/admin/tabuleiro/2", "/cliente/tabuleiro/2" }) {
            given().when().get(rota).then().statusCode(200)
                    .body("imagens.id", contains(t2, t3))
                    .body("imagens[0].url", equalTo("/imagens/" + t2))
                    .body("imagens[0].principal", equalTo(true))
                    .body("imagens[1].principal", equalTo(false))
                    .body("tamanho", equalTo("10x10"));
        }
        for (String rota : new String[] { "/admin/kit-peca/2", "/cliente/kit-peca/2" }) {
            given().when().get(rota).then().statusCode(200).body("imagens.id", contains(k1));
        }
        for (String rota : new String[] { "/admin/relogio/2", "/cliente/relogio/2" }) {
            given().when().get(rota).then().statusCode(200).body("imagens.id", contains(r1));
        }
        // Sem imagens: lista vazia (não some o campo).
        given().when().get("/cliente/tabuleiro/3").then().statusCode(200).body("imagens", empty());

        // Listagens paginadas e simples também trazem o campo.
        given().when().get("/admin/tabuleiro?pageSize=50").then().statusCode(200)
                .body("items.find { it.id == 2 }.imagens.id", contains(t2, t3));
        given().when().get("/cliente/tabuleiro").then().statusCode(200)
                .body("find { it.id == 2 }.imagens.id", contains(t2, t3));
    }

    @Test
    void galeriaDoConjuntoVemNaOrdemCertaSemDuplicarNoAdminENoCliente() throws IOException {
        // Conjunto 1 = kit 1 + tabuleiro 1 + relógio 1.
        int r1 = enviarOk("/admin/relogio/1/imagens");
        int k1 = enviarOk("/admin/kit-peca/1/imagens");
        int t1 = enviarOk("/admin/tabuleiro/1/imagens");
        int t2 = enviarOk("/admin/tabuleiro/1/imagens");
        int j1 = enviarOk("/admin/jogo-xadrez/1/imagens");
        int j2 = enviarOk("/admin/jogo-xadrez/1/imagens");
        given().when().patch("/admin/jogo-xadrez/1/imagens/" + j2 + "/principal").then().statusCode(200);

        for (String rota : new String[] { "/admin/jogo-xadrez/1", "/cliente/jogo-xadrez/1" }) {
            given().when().get(rota).then().statusCode(200)
                    .body("galeria.id", contains(j1, j2, t1, t2, k1, r1))
                    .body("galeria.origem", contains("jogo-xadrez", "jogo-xadrez", "tabuleiro", "tabuleiro",
                            "kit-peca", "relogio"))
                    .body("galeria.principal", contains(false, true, false, false, false, false))
                    .body("galeria[0].url", equalTo("/imagens/" + j1))
                    .body("imagemPrincipalUrl", equalTo("/imagens/" + j2))
                    // Componentes aninhados não repetem as imagens.
                    .body("tabuleiro", not(hasKey("imagens")))
                    .body("kitPeca", not(hasKey("imagens")))
                    .body("relogio", not(hasKey("imagens")))
                    // Campos antigos continuam lá.
                    .body("nome", equalTo("Jogo Clássico Madeira"))
                    .body("tabuleiro.tamanho", equalTo("8x8"));
        }

        given().when().get("/admin/jogo-xadrez?pageSize=50").then().statusCode(200)
                .body("items.find { it.id == 1 }.galeria", hasSize(6))
                .body("items.find { it.id == 1 }.imagemPrincipalUrl", equalTo("/imagens/" + j2));
        given().when().get("/cliente/jogo-xadrez").then().statusCode(200)
                .body("find { it.id == 1 }.galeria", hasSize(6));
    }

    @Test
    void semAdicionalAPrincipalDoConjuntoEADoTabuleiro() throws IOException {
        // Conjunto 3 = kit 1 + tabuleiro 2, sem relógio.
        int k1 = enviarOk("/admin/kit-peca/1/imagens");
        int t1 = enviarOk("/admin/tabuleiro/2/imagens");

        given().when().get("/cliente/jogo-xadrez/3").then().statusCode(200)
                .body("imagemPrincipalUrl", equalTo("/imagens/" + t1))
                .body("galeria.id", contains(t1, k1))
                .body("galeria.principal", contains(true, false))
                .body("relogio", nullValue());

        // Só com foto de kit (não entra na regra da principal): sem principal.
        given().when().delete("/admin/tabuleiro/2/imagens/" + t1).then().statusCode(204);
        given().when().get("/cliente/jogo-xadrez/3").then().statusCode(200)
                .body("imagemPrincipalUrl", nullValue())
                .body("galeria.id", contains(k1));
    }

    // ------------------------------------------------------------- utilitários

    private long novoTabuleiro() {
        return QuarkusTransaction.requiringNew().call(() -> {
            Tabuleiro t = new Tabuleiro();
            t.setTamanho("tabuleiro de teste");
            t.setCustoProducao(BigDecimal.ONE);
            t.setMaterial(em.find(Material.class, 1L));
            t.setFabricante(em.find(Fabricante.class, 1L));
            em.persist(t);
            return t.getId();
        });
    }

    /** Simula um pedido antigo que guardou esta imagem como retrato. */
    private void itemDePedidoComImagem(int imagemId) {
        QuarkusTransaction.requiringNew().run(() -> {
            PedidoItem item = new PedidoItem();
            item.setImagem(em.find(Imagem.class, (long) imagemId));
            item.setJogoNome("Conjunto antigo");
            item.setQuantidade(1);
            item.setPrecoUnitario(BigDecimal.TEN);
            em.persist(item);
        });
    }

    private Imagem buscarImagem(int id) {
        return QuarkusTransaction.requiringNew().call(() -> em.find(Imagem.class, (long) id));
    }

    private long contar(String sql) {
        return QuarkusTransaction.requiringNew()
                .call(() -> ((Number) em.createNativeQuery(sql).getSingleResult()).longValue());
    }

    static int enviarOk(String rota) throws IOException {
        return given().multiPart("arquivo", "foto.jpg", jpg(120, 80), "image/jpeg")
                .when().post(rota)
                .then().statusCode(201)
                .extract().path("id");
    }

    static byte[] jpg(int l, int a) throws IOException {
        BufferedImage img = new BufferedImage(l, a, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(0x77, 0x5A, 0x19));
        g.fillRect(0, 0, l, a);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "jpg", out);
        return out.toByteArray();
    }
}
