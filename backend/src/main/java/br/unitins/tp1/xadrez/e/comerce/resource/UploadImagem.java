package br.unitins.tp1.xadrez.e.comerce.resource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.util.List;

import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.service.ProcessadorImagem;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

/** Lê o campo multipart "arquivo" das rotas de upload de imagem. */
final class UploadImagem {

    static final String CAMPO = "arquivo";

    private UploadImagem() {
    }

    /** Exatamente 1 arquivo; recusa acima de 20 MB antes de carregar na memória. */
    static FileUpload unico(List<FileUpload> arquivos) {
        if (arquivos == null || arquivos.isEmpty()) {
            throw new BadRequestException("Envie a imagem no campo multipart '" + CAMPO + "'.");
        }
        if (arquivos.size() > 1) {
            throw new BadRequestException("Envie apenas 1 imagem por requisição.");
        }
        FileUpload arquivo = arquivos.get(0);
        if (arquivo.size() > ProcessadorImagem.MAX_ORIGINAL_BYTES) {
            throw new WebApplicationException("A imagem enviada ultrapassa o limite de 20 MB.",
                    Response.Status.REQUEST_ENTITY_TOO_LARGE);
        }
        return arquivo;
    }

    static byte[] bytes(FileUpload arquivo) {
        try {
            return Files.readAllBytes(arquivo.uploadedFile());
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao ler o arquivo enviado", e);
        }
    }
}
