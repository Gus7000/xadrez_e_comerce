package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.ServiceUnavailableException;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectsResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.ObjectIdentifier;
import software.amazon.awssdk.services.s3.model.S3Error;
import software.amazon.awssdk.services.s3.model.S3Exception;

@ApplicationScoped
public class ArmazenamentoServiceImpl implements ArmazenamentoService {

    private static final Logger LOG = Logger.getLogger(ArmazenamentoServiceImpl.class);
    /** Limite do S3 para chaves num único DeleteObjects. */
    static final int MAX_CHAVES_POR_DELETE = 1000;
    private static final String INDISPONIVEL = "O armazenamento de imagens está indisponível no momento. Tente novamente.";

    @Inject
    S3Client s3;

    @ConfigProperty(name = "app.s3.bucket")
    String bucket;

    @Override
    public void enviar(String chave, byte[] bytes, String contentType) {
        validarChave(chave);
        if (bytes == null) {
            throw new IllegalArgumentException("Conteúdo do objeto é obrigatório");
        }
        try {
            s3.putObject(b -> b.bucket(bucket).key(chave).contentType(contentType).contentLength((long) bytes.length),
                    RequestBody.fromBytes(bytes));
        } catch (SdkException e) {
            throw falha("enviar", chave, e);
        }
    }

    @Override
    public byte[] buscar(String chave) {
        validarChave(chave);
        try {
            return s3.getObjectAsBytes(b -> b.bucket(bucket).key(chave)).asByteArray();
        } catch (NoSuchKeyException e) {
            throw new NotFoundException("Imagem não encontrada no armazenamento");
        } catch (SdkException e) {
            throw falha("buscar", chave, e);
        }
    }

    @Override
    public void excluir(String chave) {
        validarChave(chave);
        try {
            s3.deleteObject(b -> b.bucket(bucket).key(chave));
        } catch (SdkException e) {
            throw falha("excluir", chave, e);
        }
    }

    @Override
    public List<ObjetoArmazenado> listar() {
        List<ObjetoArmazenado> objetos = new ArrayList<>();
        try {
            // O paginator segue o continuationToken do ListObjectsV2 até a última página.
            s3.listObjectsV2Paginator(b -> b.bucket(bucket))
                    .contents()
                    .forEach(o -> objetos.add(new ObjetoArmazenado(o.key(), o.lastModified())));
        } catch (SdkException e) {
            LOG.errorf("Falha ao listar objetos do bucket: %s", e.getClass().getSimpleName());
            throw new ServiceUnavailableException(INDISPONIVEL);
        }
        return objetos;
    }

    @Override
    public int excluirVarios(Collection<String> chaves) {
        if (chaves == null || chaves.isEmpty()) {
            return 0;
        }
        chaves.forEach(ArmazenamentoServiceImpl::validarChave);
        List<String> lista = List.copyOf(chaves);
        int removidas = 0;
        for (int i = 0; i < lista.size(); i += MAX_CHAVES_POR_DELETE) {
            removidas += excluirLote(lista.subList(i, Math.min(i + MAX_CHAVES_POR_DELETE, lista.size())));
        }
        return removidas;
    }

    private int excluirLote(List<String> lote) {
        List<ObjectIdentifier> ids = lote.stream().map(c -> ObjectIdentifier.builder().key(c).build()).toList();
        DeleteObjectsResponse resposta;
        try {
            resposta = s3.deleteObjects(b -> b.bucket(bucket).delete(d -> d.objects(ids).quiet(false)));
        } catch (S3Exception e) {
            if (e.statusCode() == 501) {
                // Provedor sem DeleteObjects: cai para um DELETE por chave.
                LOG.warn("DeleteObjects não suportado pelo provedor; apagando um por um");
                lote.forEach(this::excluir);
                return lote.size();
            }
            throw falhaLote(e);
        } catch (SdkException e) {
            throw falhaLote(e);
        }
        int removidas = resposta.deleted().size();
        int falhas = 0;
        String primeiroCodigo = null;
        for (S3Error erro : resposta.errors()) {
            if ("NoSuchKey".equals(erro.code())) {
                removidas++; // já não existia: não é erro
            } else {
                falhas++;
                if (primeiroCodigo == null) {
                    primeiroCodigo = erro.code();
                }
            }
        }
        if (falhas > 0) {
            LOG.warnf("DeleteObjects: %d de %d chaves não foram apagadas (código: %s)", falhas, lote.size(),
                    primeiroCodigo);
        }
        return removidas;
    }

    private ServiceUnavailableException falhaLote(SdkException e) {
        LOG.errorf("Falha ao apagar lote de objetos no S3: %s", e.getClass().getSimpleName());
        return new ServiceUnavailableException(INDISPONIVEL);
    }

    private static void validarChave(String chave) {
        if (chave == null || chave.isBlank()) {
            throw new IllegalArgumentException("Chave do objeto é obrigatória");
        }
    }

    // Não propaga a mensagem do SDK para o cliente (pode conter endpoint/bucket);
    // registra só a operação, a chave opaca e a classe do erro.
    private ServiceUnavailableException falha(String operacao, String chave, SdkException e) {
        LOG.errorf("Falha ao %s objeto '%s' no S3: %s", operacao, chave, e.getClass().getSimpleName());
        return new ServiceUnavailableException(INDISPONIVEL);
    }
}
