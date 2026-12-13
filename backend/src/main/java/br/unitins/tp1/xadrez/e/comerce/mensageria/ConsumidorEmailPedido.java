package br.unitins.tp1.xadrez.e.comerce.mensageria;

import org.eclipse.microprofile.reactive.messaging.Incoming;
import org.jboss.logging.Logger;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.service.PedidoEmailOutboxService;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import io.smallrye.reactive.messaging.annotations.Blocking;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class ConsumidorEmailPedido {

    private static final Logger LOG = Logger.getLogger(ConsumidorEmailPedido.class);

    private final ObjectMapper objectMapper;
    private final Mailer mailer;
    private final PedidoEmailOutboxService outboxService;
    private final MontadorEmailPedido montador;

    @Inject
    public ConsumidorEmailPedido(
            ObjectMapper objectMapper,
            Mailer mailer,
            PedidoEmailOutboxService outboxService,
            MontadorEmailPedido montador) {
        this.objectMapper = objectMapper;
        this.mailer = mailer;
        this.outboxService = outboxService;
        this.montador = montador;
    }

    @Incoming("pedido-email-in")
    @Blocking
    public void consumir(String mensagemJson) {
        MensagemPedidoEmail mensagem = desserializar(mensagemJson);
        if (outboxService.emailEnviado(mensagem.eventoId())) {
            return;
        }

        Mail email = montador.montar(mensagem);
        try {
            mailer.send(email);
        } catch (RuntimeException e) {
            outboxService.registrarFalhaNoEmail(mensagem.eventoId(), e.getMessage());
            LOG.errorf(e, "Falha ao enviar e-mail do evento %d; nova tentativa será agendada",
                    mensagem.eventoId());
            return;
        }

        outboxService.registrarEmailEnviado(mensagem.eventoId());
    }

    private MensagemPedidoEmail desserializar(String mensagemJson) {
        try {
            MensagemPedidoEmail mensagem = objectMapper.readValue(mensagemJson, MensagemPedidoEmail.class);
            if (mensagem.eventoId() == null || mensagem.tipo() == null || mensagem.pedido() == null
                    || mensagem.pedido().pedidoId() == null || mensagem.pedido().emailCliente() == null
                    || mensagem.pedido().emailCliente().isBlank() || mensagem.pedido().valorTotal() == null) {
                throw new IllegalArgumentException("Mensagem de e-mail de pedido incompleta");
            }
            return mensagem;
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Mensagem de e-mail de pedido inválida", e);
        }
    }
}
