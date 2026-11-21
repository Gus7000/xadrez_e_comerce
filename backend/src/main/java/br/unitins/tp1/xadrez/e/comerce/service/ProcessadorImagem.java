package br.unitins.tp1.xadrez.e.comerce.service;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;

import com.luciad.imageio.webp.WebPWriteParam;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

/**
 * Valida e otimiza uma imagem enviada: aceita JPG, PNG ou WebP (pelo conteúdo,
 * não pela extensão), redimensiona até 1200x1200 mantendo a proporção e
 * recodifica em WebP qualidade 0.8. A recodificação também descarta os
 * metadados do original (EXIF, GPS etc.).
 */
@ApplicationScoped
public class ProcessadorImagem {

    public static final long MAX_ORIGINAL_BYTES = 20L * 1024 * 1024;
    public static final long MAX_FINAL_BYTES = 5L * 1024 * 1024;
    public static final int MAX_DIMENSAO_ORIGINAL = 8000;
    public static final int MAX_DIMENSAO_FINAL = 1200;
    public static final float QUALIDADE_WEBP = 0.8f;
    public static final String CONTENT_TYPE_WEBP = "image/webp";

    static final String MSG_FINAL_GRANDE =
            "Mesmo após a otimização, a imagem ultrapassou o limite de 5 MB. Escolha uma imagem com menor resolução.";

    enum Formato {
        JPEG("jpeg"), PNG("png"), WEBP("webp");

        final String nomeImageIO;

        Formato(String nomeImageIO) {
            this.nomeImageIO = nomeImageIO;
        }
    }

    // Campo (e não só a constante) para o teste conseguir simular um WebP
    // acima do limite sem precisar gerar uma imagem gigantesca.
    long maxFinalBytes = MAX_FINAL_BYTES;

    public ImagemProcessada processar(byte[] original) {
        if (original == null || original.length == 0) {
            throw new BadRequestException("Nenhuma imagem foi enviada.");
        }
        if (original.length > MAX_ORIGINAL_BYTES) {
            throw new WebApplicationException("A imagem enviada ultrapassa o limite de 20 MB.",
                    Response.Status.REQUEST_ENTITY_TOO_LARGE);
        }
        Formato formato = detectarFormato(original);
        if (formato == null) {
            throw new WebApplicationException("Formato de imagem não suportado. Envie JPG, PNG ou WebP.",
                    Response.Status.UNSUPPORTED_MEDIA_TYPE);
        }

        BufferedImage imagem = ler(original, formato);
        if (formato == Formato.JPEG) {
            // Fotos de celular vêm "deitadas" com a orientação só no EXIF; como a
            // recodificação descarta o EXIF, a rotação precisa ir para os pixels.
            imagem = aplicarOrientacao(imagem, OrientacaoExif.ler(original));
        }
        BufferedImage redimensionada = redimensionar(imagem, MAX_DIMENSAO_FINAL);
        byte[] webp = gravarWebp(redimensionada);

        if (webp.length > maxFinalBytes) {
            throw new BadRequestException(MSG_FINAL_GRANDE);
        }
        return new ImagemProcessada(webp, CONTENT_TYPE_WEBP, redimensionada.getWidth(), redimensionada.getHeight());
    }

    /** Identifica o formato pelos "magic bytes" do início do arquivo. */
    static Formato detectarFormato(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return Formato.JPEG;
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return Formato.PNG;
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return Formato.WEBP;
        }
        return null;
    }

    /**
     * Lê largura/altura pelo cabeçalho (sem decodificar os pixels), recusa
     * dimensões acima do limite e só então decodifica.
     */
    private BufferedImage ler(byte[] original, Formato formato) {
        Iterator<ImageReader> readers = ImageIO.getImageReadersByFormatName(formato.nomeImageIO);
        if (!readers.hasNext()) {
            throw new IllegalStateException("Nenhum leitor ImageIO disponível para " + formato);
        }
        ImageReader reader = readers.next();
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(original))) {
            reader.setInput(in, true, true);
            int largura = reader.getWidth(0);
            int altura = reader.getHeight(0);
            if (largura <= 0 || altura <= 0) {
                throw imagemIlegivel();
            }
            if (largura > MAX_DIMENSAO_ORIGINAL || altura > MAX_DIMENSAO_ORIGINAL) {
                throw new BadRequestException("A imagem tem " + largura + "x" + altura
                        + " px; o máximo aceito é " + MAX_DIMENSAO_ORIGINAL + "x" + MAX_DIMENSAO_ORIGINAL + " px.");
            }

            // Imagens muito maiores que o destino são lidas com subamostragem
            // (pulando pixels) para economizar memória. Mantém pelo menos o
            // dobro do tamanho final, para o redimensionamento suave depois.
            ImageReadParam param = reader.getDefaultReadParam();
            int passo = Math.max(1, Math.max(largura, altura) / (MAX_DIMENSAO_FINAL * 2));
            if (passo > 1) {
                param.setSourceSubsampling(passo, passo, 0, 0);
            }
            BufferedImage imagem = reader.read(0, param);
            if (imagem == null) {
                throw imagemIlegivel();
            }
            return imagem;
        } catch (IOException | RuntimeException e) {
            if (e instanceof WebApplicationException wae) {
                throw wae;
            }
            throw imagemIlegivel();
        } finally {
            reader.dispose();
        }
    }

    private static BadRequestException imagemIlegivel() {
        return new BadRequestException("Não foi possível ler a imagem. O arquivo pode estar corrompido ou incompleto.");
    }

    /**
     * Aplica a orientação EXIF (1 a 8) aos pixels. 1 (ou desconhecida) devolve
     * a própria imagem; 5 a 8 trocam largura e altura.
     */
    static BufferedImage aplicarOrientacao(BufferedImage origem, int orientacao) {
        if (orientacao < 2 || orientacao > 8) {
            return origem;
        }
        int w = origem.getWidth();
        int h = origem.getHeight();
        boolean troca = orientacao >= 5;
        int tipo = origem.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
        BufferedImage destino = new BufferedImage(troca ? h : w, troca ? w : h, tipo);
        int dw = destino.getWidth();

        int[] linha = new int[w];
        int[] saida = new int[dw * destino.getHeight()];
        for (int y = 0; y < h; y++) {
            origem.getRGB(0, y, w, 1, linha, 0, w);
            for (int x = 0; x < w; x++) {
                int nx;
                int ny;
                switch (orientacao) {
                    case 2 -> { nx = w - 1 - x; ny = y; }              // espelhado na horizontal
                    case 3 -> { nx = w - 1 - x; ny = h - 1 - y; }      // girado 180°
                    case 4 -> { nx = x; ny = h - 1 - y; }              // espelhado na vertical
                    case 5 -> { nx = y; ny = x; }                      // transposta
                    case 6 -> { nx = h - 1 - y; ny = x; }              // girar 90° horário
                    case 7 -> { nx = h - 1 - y; ny = w - 1 - x; }      // transversa
                    default -> { nx = y; ny = w - 1 - x; }             // 8: girar 90° anti-horário
                }
                saida[ny * dw + nx] = linha[x];
            }
        }
        destino.setRGB(0, 0, dw, destino.getHeight(), saida, 0, dw);
        return destino;
    }

    /**
     * Reduz para caber em limite x limite mantendo a proporção (nunca amplia).
     * Reduz pela metade em etapas antes do passo final, o que evita o
     * serrilhado de uma redução grande feita de uma vez só.
     */
    static BufferedImage redimensionar(BufferedImage origem, int limite) {
        int largura = origem.getWidth();
        int altura = origem.getHeight();
        double escala = Math.min(1.0, Math.min((double) limite / largura, (double) limite / altura));
        int destinoL = Math.max(1, (int) Math.round(largura * escala));
        int destinoA = Math.max(1, (int) Math.round(altura * escala));
        int tipo = origem.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;

        BufferedImage atual = origem;
        int l = largura;
        int a = altura;
        do {
            if (l / 2 >= destinoL && a / 2 >= destinoA) {
                l /= 2;
                a /= 2;
            } else {
                l = destinoL;
                a = destinoA;
            }
            atual = desenhar(atual, l, a, tipo);
        } while (l != destinoL || a != destinoA);
        return atual;
    }

    private static BufferedImage desenhar(BufferedImage origem, int largura, int altura, int tipo) {
        BufferedImage destino = new BufferedImage(largura, altura, tipo);
        Graphics2D g = destino.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.drawImage(origem, 0, 0, largura, altura, null);
        } finally {
            g.dispose();
        }
        return destino;
    }

    private static byte[] gravarWebp(BufferedImage imagem) {
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByMIMEType(CONTENT_TYPE_WEBP);
        if (!writers.hasNext()) {
            throw new IllegalStateException("Nenhum gravador WebP disponível no ImageIO");
        }
        ImageWriter writer = writers.next();
        ImageWriteParam param = writer.getDefaultWriteParam();
        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        param.setCompressionType(param.getCompressionTypes()[WebPWriteParam.LOSSY_COMPRESSION]);
        param.setCompressionQuality(QUALIDADE_WEBP);

        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        try (ImageOutputStream out = ImageIO.createImageOutputStream(saida)) {
            writer.setOutput(out);
            writer.write(null, new IIOImage(imagem, null, null), param);
        } catch (IOException e) {
            throw new IllegalStateException("Falha ao gerar o WebP", e);
        } finally {
            writer.dispose();
        }
        return saida.toByteArray();
    }
}
