package br.unitins.tp1.xadrez.e.comerce.resource;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.Locale;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.service.ImagemService;
import br.unitins.tp1.xadrez.e.comerce.service.ImagemService.ConteudoImagem;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response;

/**
 * Rota pública que serve o conteúdo de uma imagem (o bucket nunca é exposto).
 * Também serve imagem desativada: pedidos antigos continuam mostrando a foto.
 */
@Path("/imagens")
@Tag(name = "Imagens")
@PermitAll
public class ImagemResource {

    /** A chave no bucket é única e o conteúdo nunca muda: cache de 1 ano. */
    static final String CACHE_CONTROL = "public, max-age=31536000, immutable";

    @Inject
    ImagemService imagemService;

    @GET
    @Path("/{id}")
    @Operation(summary = "Conteúdo da imagem (WebP). Com ?download=true, baixa como anexo")
    public Response buscar(@PathParam("id") Long id,
            @QueryParam("download") @DefaultValue("false") boolean download) {
        ConteudoImagem conteudo = imagemService.buscarConteudo(id);
        Imagem imagem = conteudo.imagem();

        Response.ResponseBuilder resposta = Response.ok(conteudo.bytes(), imagem.getContentType())
                .header(HttpHeaders.CACHE_CONTROL, CACHE_CONTROL)
                .header("X-Content-Type-Options", "nosniff");
        if (download) {
            String nome = nomeDownload(imagem);
            resposta.header("Content-Disposition", "attachment; filename=\"" + nome + "\"; filename*=UTF-8''"
                    + URLEncoder.encode(nome, StandardCharsets.UTF_8).replace("+", "%20"));
        }
        return resposta.build();
    }

    /**
     * Nome legível e seguro para o cabeçalho: parte do nome original sem
     * extensão, sem acentos, só [a-z0-9-], terminando em ".webp".
     * Ex.: "Foto do Tabuleiro (1).JPG" -> "foto-do-tabuleiro-1.webp".
     */
    static String nomeDownload(Imagem imagem) {
        String base = imagem.getNomeOriginal() == null ? "" : imagem.getNomeOriginal();
        int ponto = base.lastIndexOf('.');
        if (ponto > 0) {
            base = base.substring(0, ponto);
        }
        base = Normalizer.normalize(base, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-+|-+$)", "");
        if (base.length() > 60) {
            base = base.substring(0, 60).replaceAll("-+$", "");
        }
        return (base.isEmpty() ? "imagem-" + imagem.getId() : base) + ".webp";
    }
}
