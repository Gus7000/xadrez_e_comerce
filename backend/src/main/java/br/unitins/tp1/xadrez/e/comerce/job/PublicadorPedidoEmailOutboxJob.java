package br.unitins.tp1.xadrez.e.comerce.job;

import java.util.concurrent.CompletionException;

import org.eclipse.microprofile.reactive.messaging.Channel;
import org.eclipse.microprofile.reactive.messaging.Emitter;
import org.jboss.logging.Logger;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.mensageria.MensagemPedidoEmail;
import br.unitins.tp1.xadrez.e.comerce.service.PedidoEmailOutboxService;
import io.quarkus.scheduler.Scheduled;
import io.quarkus.scheduler.Scheduled.ConcurrentExecution;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class PublicadorPedidoEmailOutboxJob {

    private static final Logger LOG = Logger.getLogger(PublicadorPedidoEmailOutboxJob.class);

    private final PedidoEmailOutboxService outboxService;
    private final Emitter<String> emitter;
    private final ObjectMapper objectMapper;

    @Inject
    public PublicadorPedidoEmailOutboxJob(
            PedidoEmailOutboxService outboxService,
            @Channel("pedido-email-out") Emitter<String> emitter,
            ObjectMapper objectMapper) {
        this.outboxService = outboxService;
        this.emitter = emitter;
        this.objectMapper = objectMapper;
    }

    @Scheduled(identity = "publicador-outbox-email-pedido", every = "{app.pedidos.email.outbox-interval}",
            concurrentExecution = ConcurrentExecution.SKIP)
    void publicarPendentes() {
        for (MensagemPedidoEmail evento : outboxService.listarProntos()) {
            if (!publicar(evento)) {
                break;
            }
        }
    }

    private boolean publicar(MensagemPedidoEmail evento) {
        String mensagem;
        try {
            mensagem = objectMapper.writeValueAsString(evento);
        } catch (JsonProcessingException e) {
            outboxService.registrarFalha(evento.eventoId(), e.getMessage());
            LOG.errorf(e, "Falha ao serializar evento de e-mail %d", evento.eventoId());
            return true;
        }

        try {
            emitter.send(mensagem).toCompletableFuture().join();
        } catch (CompletionException | IllegalStateException e) {
            outboxService.registrarFalha(evento.eventoId(), e.getMessage());
            LOG.errorf(e, "Falha ao publicar evento de e-mail %d no RabbitMQ", evento.eventoId());
            return false;
        }

        outboxService.registrarPublicacao(evento.eventoId());
        return true;
    }
}
