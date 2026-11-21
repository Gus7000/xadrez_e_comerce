package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.repository.ImagemRepository;
import br.unitins.tp1.xadrez.e.comerce.service.ArmazenamentoService;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.mockito.InjectSpy;
import io.quarkus.test.security.TestSecurity;
import io.restassured.response.Response;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceException;

/**
 * Rotas de imagem do admin e rota pública. O storage é mockado: nada aqui
 * fala com o Garage. O processador (JPG/PNG/WebP -> WebP) é o real.
 */
@QuarkusTest
class ImagemResourceTest {

    private static final String TABULEIRO = "/admin/tabuleiro/1/imagens";
    private static final String CHAVE_TABULEIRO = "tabuleiros/1/[0-9a-f\\-]{36}\\.webp";

    @InjectMock
    ArmazenamentoService armazenamento;

    @InjectSpy
    ImagemRepository imagemRepository;

    @Inject
    EntityManager em;

    @BeforeEach
    void limparImagens() {
        reset(armazenamento, imagemRepository);
        QuarkusTransaction.requiringNew().run(() -> {
            // Referências a imagem de outros testes (retrato de pedido e foto de perfil).
            em.createNativeQuery("delete from pedido_item where pedido_id is null").executeUpdate();
            em.createNativeQuery("update usuario set id_foto = null").executeUpdate();
            for (String tabela : new String[] { "tabuleiro_imagem", "kit_peca_imagem", "relogio_imagem",
                    "jogo_xadrez_imagem" }) {
                em.createNativeQuery("delete from " + tabela).executeUpdate();
            }
            em.createNativeQuery("delete from imagem").executeUpdate();
        });
    }

    // ------------------------------------------------------------- upload

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void uploadValidoDeTabuleiroDevolve201ComJson() throws IOException {
        Response r = enviar(TABULEIRO, "Foto do Tabuleiro.png", png(1600, 900), "image/png");

        int id = r.then()
                .statusCode(201)
                .header("Location", endsWith("/imagens/" + r.path("id")))
                .body("url", equalTo("/imagens/" + r.path("id")))
                .body("principal", equalTo(true))
                .body("ordem", equalTo(1))
                .body("tamanho", greaterThan(0))
                .extract().path("id");

        ArgumentCaptor<String> chave = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<byte[]> bytes = ArgumentCaptor.forClass(byte[].class);
        verify(armazenamento).enviar(chave.capture(), bytes.capture(), eq("image/webp"));
        assertTrue(chave.getValue().matches(CHAVE_TABULEIRO), chave.getValue());
        assertArrayEquals("RIFF".getBytes(StandardCharsets.US_ASCII), Arrays.copyOf(bytes.getValue(), 4));

        Imagem salva = QuarkusTransaction.requiringNew().call(() -> em.find(Imagem.class, (long) id));
        assertEquals(chave.getValue(), salva.getChave());
        assertEquals("Foto do Tabuleiro.png", salva.getNomeOriginal());
        assertEquals("image/webp", salva.getContentType());
        assertEquals(bytes.getValue().length, salva.getTamanhoBytes());
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void sextaImagemAtivaDevolve409SemGravarNoStorage() throws IOException {
        byte[] foto = jpg(300, 200);
        for (int i = 1; i <= 5; i++) {
            enviar(TABULEIRO, "foto" + i + ".jpg", foto, "image/jpeg").then().statusCode(201)
                    .body("ordem", equalTo(i))
                    .body("principal", equalTo(i == 1));
        }

        enviar(TABULEIRO, "foto6.jpg", foto, "image/jpeg").then()
                .statusCode(409)
                .contentType(startsWith("application/problem+json"))
                .body("status", equalTo(409))
                .body("detail", equalTo("Limite de 5 imagens ativas atingido. Exclua uma imagem antes de enviar outra."));

        verify(armazenamento, times(5)).enviar(anyString(), any(byte[].class), anyString());
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void formatoInvalidoDevolve415() {
        enviar(TABULEIRO, "foto.png", "GIF89a nao sou png".getBytes(StandardCharsets.US_ASCII), "image/png")
                .then()
                .statusCode(415)
                .contentType(startsWith("application/problem+json"))
                .body("detail", equalTo("Formato de imagem não suportado. Envie JPG, PNG ou WebP."));

        verify(armazenamento, never()).enviar(anyString(), any(byte[].class), anyString());
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void requisicaoSemOCampoArquivoDevolve400() {
        given().multiPart("outro", "x.png", new byte[] { 1 }, "image/png")
                .when().post(TABULEIRO)
                .then().statusCode(400)
                .body("detail", equalTo("Envie a imagem no campo multipart 'arquivo'."));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void falhaAoGravarNoBancoApagaOObjetoDoStorage() throws IOException {
        doThrow(new PersistenceException("falha simulada")).when(imagemRepository).persist(any(Imagem.class));

        enviar(TABULEIRO, "foto.jpg", jpg(200, 200), "image/jpeg").then().statusCode(500);

        ArgumentCaptor<String> enviada = ArgumentCaptor.forClass(String.class);
        verify(armazenamento).enviar(enviada.capture(), any(byte[].class), eq("image/webp"));
        verify(armazenamento).excluir(enviada.getValue()); // sem arquivo órfão
        given().when().get(TABULEIRO).then().statusCode(200).body("$", hasSize(0));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void outrosDonosUsamSuasPastas() throws IOException {
        byte[] foto = jpg(100, 100);
        enviar("/admin/kit-peca/1/imagens", "k.jpg", foto, "image/jpeg").then().statusCode(201);
        enviar("/admin/relogio/1/imagens", "r.jpg", foto, "image/jpeg").then().statusCode(201);
        enviar("/admin/jogo-xadrez/1/imagens", "j.jpg", foto, "image/jpeg").then().statusCode(201);

        ArgumentCaptor<String> chaves = ArgumentCaptor.forClass(String.class);
        verify(armazenamento, times(3)).enviar(chaves.capture(), any(byte[].class), eq("image/webp"));
        assertTrue(chaves.getAllValues().get(0).startsWith("kits/1/"));
        assertTrue(chaves.getAllValues().get(1).startsWith("relogios/1/"));
        assertTrue(chaves.getAllValues().get(2).startsWith("conjuntos/1/"));
    }

    // ------------------------------------------------------------- segurança

    @Test
    void semTokenDevolve401() {
        given().when().get(TABULEIRO).then().statusCode(401);
        given().multiPart("arquivo", "f.png", new byte[] { 1 }, "image/png")
                .when().post(TABULEIRO).then().statusCode(401);
        given().when().delete(TABULEIRO + "/1").then().statusCode(401);
        verify(armazenamento, never()).enviar(anyString(), any(byte[].class), anyString());
    }

    @Test
    @TestSecurity(user = "cliente", roles = "CLIENTE")
    void tokenSemAdminDevolve403() {
        given().when().get(TABULEIRO).then().statusCode(403);
        given().multiPart("arquivo", "f.png", new byte[] { 1 }, "image/png")
                .when().post(TABULEIRO).then().statusCode(403);
        given().when().patch(TABULEIRO + "/1/principal").then().statusCode(403);
        verify(armazenamento, never()).enviar(anyString(), any(byte[].class), anyString());
    }

    // ------------------------------------------------------------- listar / principal / excluir

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void listaAsAtivasEmOrdem() throws IOException {
        int a = enviarOk(TABULEIRO);
        int b = enviarOk(TABULEIRO);
        int c = enviarOk(TABULEIRO);

        given().when().get(TABULEIRO).then()
                .statusCode(200)
                .body("$", hasSize(3))
                .body("id", equalTo(java.util.List.of(a, b, c)))
                .body("ordem", equalTo(java.util.List.of(1, 2, 3)))
                .body("principal", equalTo(java.util.List.of(true, false, false)))
                .body("[0].url", equalTo("/imagens/" + a));

        // cada dono só vê as suas
        given().when().get("/admin/tabuleiro/2/imagens").then().statusCode(200).body("$", hasSize(0));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void trocaAPrincipal() throws IOException {
        int a = enviarOk(TABULEIRO);
        int b = enviarOk(TABULEIRO);

        given().when().patch(TABULEIRO + "/" + b + "/principal").then()
                .statusCode(200)
                .body("id", equalTo(b))
                .body("principal", equalTo(true));

        given().when().get(TABULEIRO).then()
                .body("find { it.id == " + a + " }.principal", equalTo(false))
                .body("find { it.id == " + b + " }.principal", equalTo(true));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void excluirAPrincipalPromoveAProximaEApagaDoStorage() throws IOException {
        int a = enviarOk(TABULEIRO);
        int b = enviarOk(TABULEIRO);
        int c = enviarOk(TABULEIRO);
        String chaveA = chaveDe(a);

        given().when().delete(TABULEIRO + "/" + a).then().statusCode(204);

        verify(armazenamento).excluir(chaveA);
        given().when().get(TABULEIRO).then()
                .statusCode(200)
                .body("id", equalTo(java.util.List.of(b, c)))
                .body("principal", equalTo(java.util.List.of(true, false)));
        assertEquals(null, QuarkusTransaction.requiringNew().call(() -> em.find(Imagem.class, (long) a)));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void excluirLiberaVagaParaNovoUpload() throws IOException {
        int primeira = 0;
        for (int i = 0; i < 5; i++) {
            int id = enviarOk(TABULEIRO);
            primeira = primeira == 0 ? id : primeira;
        }
        given().when().delete(TABULEIRO + "/" + primeira).then().statusCode(204);

        enviar(TABULEIRO, "nova.jpg", jpg(50, 50), "image/jpeg").then().statusCode(201)
                .body("ordem", equalTo(6))
                .body("principal", equalTo(false));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void donoOuImagemInexistenteOuDeOutroDonoDevolve404() throws IOException {
        int doTabuleiro1 = enviarOk(TABULEIRO);

        enviar("/admin/tabuleiro/9999/imagens", "f.jpg", jpg(10, 10), "image/jpeg").then()
                .statusCode(404).body("detail", equalTo("Tabuleiro não encontrado"));
        given().when().get("/admin/relogio/9999/imagens").then()
                .statusCode(404).body("detail", equalTo("Relógio não encontrado"));
        given().when().delete(TABULEIRO + "/999999").then()
                .statusCode(404).body("detail", equalTo("Imagem não encontrada"));
        // a imagem existe, mas é do tabuleiro 1
        given().when().patch("/admin/tabuleiro/2/imagens/" + doTabuleiro1 + "/principal").then().statusCode(404);
        given().when().delete("/admin/tabuleiro/2/imagens/" + doTabuleiro1).then().statusCode(404);

        verify(armazenamento, never()).excluir(anyString());
        given().when().get(TABULEIRO).then().body("$", hasSize(1));
    }

    // ------------------------------------------------------------- rota pública

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void rotaPublicaServeWebpComCacheLongo() throws IOException {
        int id = enviarOk(TABULEIRO, "Foto do Tabuleiro (1).JPG");
        byte[] conteudo = "RIFF0000WEBPconteudo".getBytes(StandardCharsets.US_ASCII);
        when(armazenamento.buscar(chaveDe(id))).thenReturn(conteudo);

        byte[] corpo = given().when().get("/imagens/" + id).then()
                .statusCode(200)
                .contentType("image/webp")
                .header("Cache-Control", "public, max-age=31536000, immutable")
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Disposition", nullValue())
                .extract().asByteArray();
        assertArrayEquals(conteudo, corpo);
    }

    @Test
    void rotaPublicaNaoExigeTokenEFuncionaParaImagemDesativada() {
        long id = imagemDireta("tabuleiros/1/desativada.webp", "antiga.png", false);
        when(armazenamento.buscar("tabuleiros/1/desativada.webp")).thenReturn(new byte[] { 1, 2, 3 });

        given().when().get("/imagens/" + id).then()
                .statusCode(200)
                .contentType("image/webp");
    }

    @Test
    void downloadDevolveAnexoComNomeLegivel() {
        long id = imagemDireta("tabuleiros/1/x.webp", "Foto do Tabuleiro (1).JPG", true);
        when(armazenamento.buscar("tabuleiros/1/x.webp")).thenReturn(new byte[] { 1 });

        given().when().get("/imagens/" + id + "?download=true").then()
                .statusCode(200)
                .contentType("image/webp")
                .header("Content-Disposition",
                        "attachment; filename=\"foto-do-tabuleiro-1.webp\"; filename*=UTF-8''foto-do-tabuleiro-1.webp");

        long semNome = imagemDireta("tabuleiros/1/y.webp", null, true);
        when(armazenamento.buscar("tabuleiros/1/y.webp")).thenReturn(new byte[] { 1 });
        given().when().get("/imagens/" + semNome + "?download=true").then()
                .header("Content-Disposition", startsWith("attachment; filename=\"imagem-" + semNome + ".webp\""));
    }

    @Test
    void rotaPublicaDevolve404ParaImagemInexistente() {
        given().when().get("/imagens/999999").then()
                .statusCode(404)
                .contentType(startsWith("application/problem+json"))
                .body("detail", equalTo("Imagem não encontrada"));
    }

    // ------------------------------------------------------------- utilitários

    private static Response enviar(String rota, String nome, byte[] bytes, String tipo) {
        return given().multiPart("arquivo", nome, bytes, tipo).when().post(rota);
    }

    private static int enviarOk(String rota) throws IOException {
        return enviarOk(rota, "foto.jpg");
    }

    private static int enviarOk(String rota, String nome) throws IOException {
        return enviar(rota, nome, jpg(120, 80), "image/jpeg").then().statusCode(201).extract().path("id");
    }

    private String chaveDe(int id) {
        return QuarkusTransaction.requiringNew().call(() -> em.find(Imagem.class, (long) id).getChave());
    }

    /** Imagem gravada direto no banco (sem dono), para testar a rota pública. */
    private long imagemDireta(String chave, String nomeOriginal, boolean ativa) {
        return QuarkusTransaction.requiringNew().call(() -> {
            Imagem i = new Imagem();
            i.setChave(chave);
            i.setNomeOriginal(nomeOriginal);
            i.setContentType("image/webp");
            i.setTamanhoBytes(3);
            i.setOrdem(1);
            i.setAtiva(ativa);
            em.persist(i);
            return i.getId();
        });
    }

    private static byte[] jpg(int l, int a) throws IOException {
        return codificar(l, a, "jpg");
    }

    private static byte[] png(int l, int a) throws IOException {
        return codificar(l, a, "png");
    }

    private static byte[] codificar(int l, int a, String formato) throws IOException {
        BufferedImage img = new BufferedImage(l, a, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(0x77, 0x5A, 0x19));
        g.fillRect(0, 0, l, a);
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, l / 2, a / 2);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, formato, out);
        return out.toByteArray();
    }
}
