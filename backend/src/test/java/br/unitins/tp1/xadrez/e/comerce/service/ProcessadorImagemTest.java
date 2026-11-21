package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Random;
import java.util.zip.CRC32;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import jakarta.ws.rs.WebApplicationException;

/** Teste de unidade puro (sem Quarkus): todas as imagens são geradas aqui. */
class ProcessadorImagemTest {

    private ProcessadorImagem processador;

    @BeforeEach
    void setUp() {
        processador = new ProcessadorImagem();
    }

    // ---------- conversão para WebP ----------

    @Test
    void jpgViraWebpValidoMantendoTamanhoQuandoPequeno() throws IOException {
        byte[] jpg = codificar(desenho(800, 600, false), "jpg");

        ImagemProcessada r = processador.processar(jpg);

        assertWebpValido(r.bytes());
        assertEquals("image/webp", r.contentType());
        assertEquals(800, r.largura());
        assertEquals(600, r.altura());
        assertEquals(r.bytes().length, r.tamanhoBytes());
    }

    @Test
    void pngComTransparenciaViraWebpValido() throws IOException {
        byte[] png = codificar(desenho(640, 480, true), "png");

        ImagemProcessada r = processador.processar(png);

        assertWebpValido(r.bytes());
        BufferedImage lida = ImageIO.read(new ByteArrayInputStream(r.bytes()));
        assertNotNull(lida, "o WebP gerado deve ser legível pelo ImageIO");
        assertEquals(640, lida.getWidth());
        assertEquals(480, lida.getHeight());
    }

    @Test
    void webpDeEntradaTambemEAceito() throws IOException {
        byte[] webpOriginal = processador.processar(codificar(desenho(1600, 900, false), "png")).bytes();

        ImagemProcessada r = processador.processar(webpOriginal);

        assertWebpValido(r.bytes());
        assertEquals(1200, r.largura());
        assertEquals(675, r.altura());
    }

    // ---------- redimensionamento ----------

    @Test
    void paisagemGrandeFicaCom1200DeLarguraMantendoProporcao() throws IOException {
        ImagemProcessada r = processador.processar(codificar(desenho(3000, 2000, false), "jpg"));

        assertEquals(1200, r.largura());
        assertEquals(800, r.altura());
        assertSaidaAte1200(r);
    }

    @Test
    void retratoGrandeFicaCom1200DeAlturaMantendoProporcao() throws IOException {
        ImagemProcessada r = processador.processar(codificar(desenho(1000, 2400, false), "png"));

        assertEquals(500, r.largura());
        assertEquals(1200, r.altura());
        assertSaidaAte1200(r);
    }

    @Test
    void imagemProximaDoLimiteDeDimensaoEAceitaEReduzida() throws IOException {
        // 7000x3500 passa pela subamostragem na leitura e ainda chega a 1200x600.
        ImagemProcessada r = processador.processar(codificar(desenho(7000, 3500, false), "jpg"));

        assertEquals(1200, r.largura());
        assertEquals(600, r.altura());
    }

    // ---------- recusas ----------

    @Test
    void formatoInvalidoEhRecusadoCom415() {
        byte[] gif = "GIF89a qualquer coisa".getBytes(StandardCharsets.US_ASCII);
        byte[] texto = "não sou uma imagem".getBytes(StandardCharsets.UTF_8);

        assertStatus(415, () -> processador.processar(gif));
        assertStatus(415, () -> processador.processar(texto));
    }

    @Test
    void extensaoOuNomeNaoImportamSoOConteudo() throws IOException {
        // Um PNG de verdade é aceito mesmo que o cliente diga que é outra coisa:
        // o processador nem recebe nome/Content-Type, só os bytes.
        byte[] png = codificar(desenho(10, 10, false), "png");
        assertWebpValido(processador.processar(png).bytes());
    }

    @Test
    void arquivoVazioEhRecusado() {
        assertStatus(400, () -> processador.processar(new byte[0]));
        assertStatus(400, () -> processador.processar(null));
    }

    @Test
    void dimensaoGiganteEhRecusadaAntesDeDecodificar() {
        // PNG só com cabeçalho declarando 9000x9000 (sem pixels): se o
        // processador tentasse decodificar, falharia de outro jeito.
        WebApplicationException e = assertStatus(400, () -> processador.processar(pngSoCabecalho(9000, 9000)));
        assertTrue(e.getMessage().contains("9000x9000"), e.getMessage());

        assertStatus(400, () -> processador.processar(pngSoCabecalho(8001, 10)));
        assertStatus(400, () -> processador.processar(pngSoCabecalho(10, 8001)));
    }

    @Test
    void originalAcimaDe20MbEhRecusadoCom413() {
        byte[] grande = new byte[(int) ProcessadorImagem.MAX_ORIGINAL_BYTES + 1];
        grande[0] = (byte) 0xFF; // parece JPEG, mas é recusado só pelo tamanho
        grande[1] = (byte) 0xD8;
        grande[2] = (byte) 0xFF;

        WebApplicationException e = assertStatus(413, () -> processador.processar(grande));
        assertTrue(e.getMessage().contains("20 MB"));
    }

    @Test
    void arquivoTruncadoEhRecusado() throws IOException {
        byte[] png = codificar(desenho(300, 300, false), "png");
        byte[] truncado = Arrays.copyOf(png, png.length / 2);

        assertStatus(400, () -> processador.processar(truncado));
    }

    @Test
    void webpFinalAcimaDoLimiteEhRecusadoComAMensagemCombinada() throws IOException {
        processador.maxFinalBytes = 1024; // ruído aleatório nunca cabe em 1 KB
        byte[] png = codificar(ruido(600, 600), "png");

        WebApplicationException e = assertStatus(400, () -> processador.processar(png));
        assertEquals("Mesmo após a otimização, a imagem ultrapassou o limite de 5 MB. "
                + "Escolha uma imagem com menor resolução.", e.getMessage());
    }

    // ---------- orientação EXIF (fotos de celular) ----------

    @Test
    void orientacao6GiraNoventaGrausNoSentidoHorario() throws IOException {
        // 400x200: metade esquerda vermelha, direita azul. Girando 90° horário,
        // a esquerda vai para cima: fica 200x400, vermelho em cima, azul embaixo.
        byte[] jpg = comExif(codificar(metades(400, 200), "jpg"), 6, true);

        ImagemProcessada r = processador.processar(jpg);

        assertEquals(200, r.largura());
        assertEquals(400, r.altura());
        BufferedImage lida = ImageIO.read(new ByteArrayInputStream(r.bytes()));
        assertCor(lida, 100, 20, Color.RED);
        assertCor(lida, 100, 380, Color.BLUE);
    }

    @Test
    void orientacao8GiraNoventaGrausAntiHorarioComExifLittleEndian() throws IOException {
        byte[] jpg = comExif(codificar(metades(400, 200), "jpg"), 8, false);

        ImagemProcessada r = processador.processar(jpg);

        assertEquals(200, r.largura());
        assertEquals(400, r.altura());
        BufferedImage lida = ImageIO.read(new ByteArrayInputStream(r.bytes()));
        assertCor(lida, 100, 20, Color.BLUE);   // a direita foi para cima
        assertCor(lida, 100, 380, Color.RED);
    }

    @Test
    void orientacao3GiraCentoEOitentaGraus() throws IOException {
        ImagemProcessada r = processador.processar(comExif(codificar(metades(400, 200), "jpg"), 3, true));

        assertEquals(400, r.largura());
        assertEquals(200, r.altura());
        BufferedImage lida = ImageIO.read(new ByteArrayInputStream(r.bytes()));
        assertCor(lida, 20, 100, Color.BLUE);
        assertCor(lida, 380, 100, Color.RED);
    }

    @Test
    void orientacaoAplicadaAntesDoRedimensionamento() throws IOException {
        // 2400x1200 com orientação 6 vira retrato: deve sair 600x1200, não 1200x600.
        ImagemProcessada r = processador.processar(comExif(codificar(metades(2400, 1200), "jpg"), 6, true));

        assertEquals(600, r.largura());
        assertEquals(1200, r.altura());
    }

    @Test
    void todasAsOitoOrientacoesMapeiamOsCantosCorretamente() {
        // 3x2, pixel (0,0) marcado. Onde ele deve parar em cada orientação:
        BufferedImage img = new BufferedImage(3, 2, BufferedImage.TYPE_INT_RGB);
        img.setRGB(0, 0, 0xFFFFFF);
        int[][] esperado = { null, { 0, 0 }, { 2, 0 }, { 2, 1 }, { 0, 1 }, { 0, 0 }, { 1, 0 }, { 1, 2 }, { 0, 2 } };
        for (int o = 1; o <= 8; o++) {
            BufferedImage r = ProcessadorImagem.aplicarOrientacao(img, o);
            assertEquals(o >= 5 ? 2 : 3, r.getWidth(), "largura na orientação " + o);
            assertEquals(0xFFFFFF, r.getRGB(esperado[o][0], esperado[o][1]) & 0xFFFFFF, "orientação " + o);
        }
    }

    @Test
    void exifAusenteOuCorrompidoNaoGiraNemQuebra() throws IOException {
        byte[] semExif = codificar(metades(400, 200), "jpg");
        assertEquals(400, processador.processar(semExif).largura());

        byte[] corrompido = comExif(semExif, 6, true);
        corrompido[2 + 4 + 6] = 'X'; // estraga o "MM" do cabeçalho TIFF
        assertEquals(400, processador.processar(corrompido).largura());

        assertEquals(1, OrientacaoExif.ler(new byte[] { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE1, 0x7F }));
    }

    // ---------- utilitários ----------

    private static BufferedImage metades(int l, int a) {
        BufferedImage img = new BufferedImage(l, a, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, l / 2, a);
        g.setColor(Color.BLUE);
        g.fillRect(l / 2, 0, l - l / 2, a);
        g.dispose();
        return img;
    }

    /** Compara pela cor dominante (JPEG/WebP são com perdas). */
    private static void assertCor(BufferedImage img, int x, int y, Color esperada) {
        Color c = new Color(img.getRGB(x, y));
        boolean ok = esperada.equals(Color.RED) ? c.getRed() > 180 && c.getBlue() < 80
                : c.getBlue() > 180 && c.getRed() < 80;
        assertTrue(ok, "pixel (" + x + "," + y + ") = " + c + ", esperado " + esperada);
    }

    /** Insere um APP1/Exif mínimo com a tag Orientation logo após o SOI. */
    private static byte[] comExif(byte[] jpeg, int orientacao, boolean bigEndian) {
        java.nio.ByteOrder ordem = bigEndian ? java.nio.ByteOrder.BIG_ENDIAN : java.nio.ByteOrder.LITTLE_ENDIAN;
        ByteBuffer tiff = ByteBuffer.allocate(8 + 2 + 12 + 4).order(ordem);
        tiff.put(bigEndian ? (byte) 'M' : (byte) 'I').put(bigEndian ? (byte) 'M' : (byte) 'I')
                .putShort((short) 42).putInt(8)            // cabeçalho TIFF, IFD0 no offset 8
                .putShort((short) 1)                        // 1 entrada
                .putShort((short) 0x0112).putShort((short) 3).putInt(1) // Orientation, SHORT, 1 valor
                .putShort((short) orientacao).putShort((short) 0)
                .putInt(0);                                 // sem próximo IFD
        byte[] exif = "Exif\0\0".getBytes(StandardCharsets.ISO_8859_1);
        int tamanho = 2 + exif.length + tiff.capacity();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(jpeg, 0, 2);                              // SOI
        out.write(0xFF);
        out.write(0xE1);
        out.write(tamanho >> 8);
        out.write(tamanho & 0xFF);
        out.writeBytes(exif);
        out.writeBytes(tiff.array());
        out.write(jpeg, 2, jpeg.length - 2);
        return out.toByteArray();
    }


    private static void assertWebpValido(byte[] b) {
        assertTrue(b.length > 12, "WebP vazio");
        assertArrayEquals("RIFF".getBytes(StandardCharsets.US_ASCII), Arrays.copyOfRange(b, 0, 4));
        assertArrayEquals("WEBP".getBytes(StandardCharsets.US_ASCII), Arrays.copyOfRange(b, 8, 12));
        // bytes 4..7: tamanho do bloco RIFF (little-endian) = tamanho total - 8
        int tamanhoRiff = ByteBuffer.wrap(b, 4, 4).order(java.nio.ByteOrder.LITTLE_ENDIAN).getInt();
        assertEquals(b.length - 8, tamanhoRiff);
    }

    private static void assertSaidaAte1200(ImagemProcessada r) throws IOException {
        BufferedImage lida = ImageIO.read(new ByteArrayInputStream(r.bytes()));
        assertTrue(lida.getWidth() <= 1200 && lida.getHeight() <= 1200,
                lida.getWidth() + "x" + lida.getHeight());
    }

    private static WebApplicationException assertStatus(int status, org.junit.jupiter.api.function.Executable ex) {
        WebApplicationException e = assertThrows(WebApplicationException.class, ex);
        assertEquals(status, e.getResponse().getStatus(), e.getMessage());
        return e;
    }

    private static BufferedImage desenho(int l, int a, boolean alpha) {
        BufferedImage img = new BufferedImage(l, a, alpha ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(alpha ? new Color(0, 0, 0, 0) : Color.WHITE);
        g.fillRect(0, 0, l, a);
        int casa = Math.max(1, Math.min(l, a) / 8);
        for (int y = 0; y < a; y += casa) {
            for (int x = 0; x < l; x += casa) {
                if (((x / casa) + (y / casa)) % 2 == 0) {
                    g.setColor(new Color(50, 34, 20, alpha ? 200 : 255));
                    g.fillRect(x, y, casa, casa);
                }
            }
        }
        g.dispose();
        return img;
    }

    private static BufferedImage ruido(int l, int a) {
        BufferedImage img = new BufferedImage(l, a, BufferedImage.TYPE_INT_RGB);
        Random r = new Random(42);
        for (int y = 0; y < a; y++) {
            for (int x = 0; x < l; x++) {
                img.setRGB(x, y, r.nextInt(0xFFFFFF));
            }
        }
        return img;
    }

    private static byte[] codificar(BufferedImage img, String formato) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(img, formato, out), "sem writer para " + formato);
        return out.toByteArray();
    }

    /** PNG mínimo: assinatura + IHDR (com CRC correto) + IEND, sem pixels. */
    private static byte[] pngSoCabecalho(int largura, int altura) {
        ByteBuffer ihdr = ByteBuffer.allocate(13).putInt(largura).putInt(altura)
                .put((byte) 8).put((byte) 2).put((byte) 0).put((byte) 0).put((byte) 0);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.writeBytes(new byte[] { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A });
        chunk(out, "IHDR", ihdr.array());
        chunk(out, "IEND", new byte[0]);
        return out.toByteArray();
    }

    private static void chunk(ByteArrayOutputStream out, String tipo, byte[] dados) {
        byte[] t = tipo.getBytes(StandardCharsets.US_ASCII);
        CRC32 crc = new CRC32();
        crc.update(t);
        crc.update(dados);
        out.writeBytes(ByteBuffer.allocate(4).putInt(dados.length).array());
        out.writeBytes(t);
        out.writeBytes(dados);
        out.writeBytes(ByteBuffer.allocate(4).putInt((int) crc.getValue()).array());
    }
}
