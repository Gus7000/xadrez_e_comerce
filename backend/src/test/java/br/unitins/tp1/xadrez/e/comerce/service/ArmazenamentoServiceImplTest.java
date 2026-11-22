package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.function.Consumer;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.service.ArmazenamentoService.ObjetoArmazenado;
import jakarta.ws.rs.ServiceUnavailableException;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectsRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectsResponse;
import software.amazon.awssdk.services.s3.model.DeletedObject;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Request;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Response;
import software.amazon.awssdk.services.s3.model.S3Error;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.model.S3Object;
import software.amazon.awssdk.services.s3.paginators.ListObjectsV2Iterable;

/** Adaptador S3 com o S3Client mockado (sem Garage). */
class ArmazenamentoServiceImplTest {

    private S3Client s3;
    private ArmazenamentoServiceImpl armazenamento;

    @BeforeEach
    void preparar() {
        s3 = mock(S3Client.class);
        armazenamento = new ArmazenamentoServiceImpl();
        armazenamento.s3 = s3;
        armazenamento.bucket = "bucket-teste";
    }

    @Test
    @SuppressWarnings("unchecked")
    void listarSegueAPaginacaoDoListObjectsV2() {
        Instant t = Instant.parse("2026-01-01T00:00:00Z");
        when(s3.listObjectsV2Paginator(any(Consumer.class))).thenAnswer(i -> new ListObjectsV2Iterable(s3,
                ListObjectsV2Request.builder().bucket("bucket-teste").build()));
        when(s3.listObjectsV2(any(ListObjectsV2Request.class))).thenAnswer(i -> {
            ListObjectsV2Request req = i.getArgument(0);
            if (req.continuationToken() == null) {
                return ListObjectsV2Response.builder().isTruncated(true).nextContinuationToken("pagina-2")
                        .contents(S3Object.builder().key("a").lastModified(t).build()).build();
            }
            return ListObjectsV2Response.builder().isTruncated(false)
                    .contents(S3Object.builder().key("b").lastModified(t).build()).build();
        });

        assertEquals(List.of(new ObjetoArmazenado("a", t), new ObjetoArmazenado("b", t)), armazenamento.listar());
        verify(s3, times(2)).listObjectsV2(any(ListObjectsV2Request.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void objetoQueJaNaoExisteContaComoRemovidoSemErro() {
        when(s3.deleteObjects(any(Consumer.class))).thenReturn(DeleteObjectsResponse.builder()
                .deleted(DeletedObject.builder().key("existia").build())
                .errors(S3Error.builder().key("sumiu").code("NoSuchKey").build())
                .build());

        assertEquals(2, armazenamento.excluirVarios(List.of("existia", "sumiu")));
    }

    @Test
    @SuppressWarnings("unchecked")
    void erroDeUmaChaveNaoContaComoRemovida() {
        when(s3.deleteObjects(any(Consumer.class))).thenReturn(DeleteObjectsResponse.builder()
                .deleted(DeletedObject.builder().key("ok").build())
                .errors(S3Error.builder().key("negado").code("AccessDenied").build())
                .build());

        assertEquals(1, armazenamento.excluirVarios(List.of("ok", "negado")));
    }

    @Test
    @SuppressWarnings("unchecked")
    void divideEmLotesDeAteMilChaves() {
        when(s3.deleteObjects(any(Consumer.class))).thenReturn(DeleteObjectsResponse.builder().build());
        List<String> chaves = IntStream.range(0, 2500).mapToObj(i -> "k" + i).toList();

        armazenamento.excluirVarios(chaves);

        verify(s3, times(3)).deleteObjects(any(Consumer.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void semDeleteObjectsApagaUmPorUm() {
        when(s3.deleteObjects(any(Consumer.class)))
                .thenThrow(S3Exception.builder().statusCode(501).message("NotImplemented").build());

        assertEquals(2, armazenamento.excluirVarios(List.of("a", "b")));
        verify(s3, times(2)).deleteObject(any(Consumer.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void listaVaziaNaoChamaOStorage() {
        assertEquals(0, armazenamento.excluirVarios(List.of()));
        verify(s3, never()).deleteObjects(any(Consumer.class));
        verify(s3, never()).deleteObjects(any(DeleteObjectsRequest.class));
        verify(s3, never()).deleteObject(any(DeleteObjectRequest.class));
    }

    @Test
    @SuppressWarnings("unchecked")
    void storageForaDoArViraServiceUnavailable() {
        when(s3.listObjectsV2Paginator(any(Consumer.class))).thenThrow(SdkClientException.create("recusado"));
        when(s3.deleteObjects(any(Consumer.class))).thenThrow(SdkClientException.create("recusado"));

        assertThrows(ServiceUnavailableException.class, armazenamento::listar);
        assertThrows(ServiceUnavailableException.class, () -> armazenamento.excluirVarios(List.of("a")));
    }
}
