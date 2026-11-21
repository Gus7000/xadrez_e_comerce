package br.unitins.tp1.xadrez.e.comerce.service;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.ServiceUnavailableException;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

@ApplicationScoped
public class ArmazenamentoServiceImpl implements ArmazenamentoService {

    private static final Logger LOG = Logger.getLogger(ArmazenamentoServiceImpl.class);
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
