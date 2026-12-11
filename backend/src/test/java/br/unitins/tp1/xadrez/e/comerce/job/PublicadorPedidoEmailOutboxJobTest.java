package br.unitins.tp1.xadrez.e.comerce.job;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;

import org.eclipse.microprofile.reactive.messaging.Emitter;
import org.eclipse.microprofile.reactive.messaging.Message;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.mensageria.MensagemPedidoEmail;
import br.unitins.tp1.xadrez.e.comerce.mensageria.PedidoEmailDados;
import br.unitins.tp1.xadrez.e.comerce.service.PedidoEmailOutboxService;

class PublicadorPedidoEmailOutboxJobTest {

    private PedidoEmailOutboxService outboxService;
    private TestEmitter emitter;
    private PublicadorPedidoEmailOutboxJob job;
    private MensagemPedidoEmail evento;

    @BeforeEach
    void setUp() {
        outboxService = mock(PedidoEmailOutboxService.class);
        emitter = new TestEmitter();
        job = new PublicadorPedidoEmailOutboxJob(outboxService, emitter, new ObjectMapper());
        evento = new MensagemPedidoEmail(
                7L,
                EventoPedidoEmailTipo.PEDIDO_CRIADO,
                new PedidoEmailDados(42L, "cliente@example.com", "Cliente", java.math.BigDecimal.TEN));
    }

    @Test
    void marcaEventoPublicadoSomenteAposConfirmacaoDoBroker() {
        when(outboxService.listarProntos()).thenReturn(List.of(evento));

        job.publicarPendentes();

        assertEquals(1, emitter.mensagens.size());
        verify(outboxService).registrarPublicacao(7L);
        verify(outboxService, never()).registrarFalha(eq(7L), anyString());
    }

    @Test
    void falhaDePublicacaoPermaneceNoOutboxParaRetry() {
        when(outboxService.listarProntos()).thenReturn(List.of(evento));
        emitter.resultado = CompletableFuture.failedFuture(new IllegalStateException("broker indisponível"));

        job.publicarPendentes();

        assertEquals(1, emitter.mensagens.size());
        verify(outboxService).registrarFalha(eq(7L), contains("broker indisponível"));
        verify(outboxService, never()).registrarPublicacao(7L);
    }

    private static class TestEmitter implements Emitter<String> {

        private final List<String> mensagens = new ArrayList<>();
        private CompletionStage<Void> resultado = CompletableFuture.completedFuture(null);

        @Override
        public CompletionStage<Void> send(String payload) {
            mensagens.add(payload);
            return resultado;
        }

        @Override
        public <M extends Message<? extends String>> void send(M message) {
            throw new UnsupportedOperationException();
        }

        @Override
        public void complete() {
            throw new UnsupportedOperationException();
        }

        @Override
        public void error(Exception exception) {
            throw new UnsupportedOperationException();
        }

        @Override
        public boolean isCancelled() {
            return false;
        }

        @Override
        public boolean hasRequests() {
            return true;
        }
    }
}
