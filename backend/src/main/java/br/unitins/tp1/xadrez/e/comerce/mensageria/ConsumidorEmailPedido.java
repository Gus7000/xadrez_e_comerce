package br.unitins.tp1.xadrez.e.comerce.mensageria;

import java.text.NumberFormat;
import java.util.Locale;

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

    @Inject
    public ConsumidorEmailPedido(
            ObjectMapper objectMapper,
            Mailer mailer,
            PedidoEmailOutboxService outboxService) {
        this.objectMapper = objectMapper;
        this.mailer = mailer;
        this.outboxService = outboxService;
    }

    @Incoming("pedido-email-in")
    @Blocking
    public void consumir(String mensagemJson) {
        MensagemPedidoEmail mensagem = desserializar(mensagemJson);
        if (outboxService.emailEnviado(mensagem.eventoId())) {
            return;
        }

        Mail email = criarEmail(mensagem);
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

    private Mail criarEmail(MensagemPedidoEmail mensagem) {
        String saudacao = mensagem.pedido().nomeCliente() == null
                || mensagem.pedido().nomeCliente().isBlank()
                        ? "Olá,"
                        : "Olá " + mensagem.pedido().nomeCliente() + ",";
        String pedidoId = mensagem.pedido().pedidoId().toString();
        String total = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("pt-BR"))
                .format(mensagem.pedido().valorTotal());

        String assunto = switch (mensagem.tipo()) {
            case PEDIDO_CRIADO -> "Recebemos seu pedido #" + pedidoId;
            case PAGAMENTO_APROVADO -> "Pagamento aprovado para o pedido #" + pedidoId;
            case PAGAMENTO_RECUSADO -> "Pagamento recusado para o pedido #" + pedidoId;
            case PEDIDO_ENVIADO -> "Seu pedido #" + pedidoId + " foi enviado";
            case PEDIDO_ENTREGUE -> "Seu pedido #" + pedidoId + " foi entregue";
        };
        String detalhe = switch (mensagem.tipo()) {
            case PEDIDO_CRIADO -> "Recebemos seu pedido, no valor de " + total
                    + ". Ele está aguardando o pagamento.";
            case PAGAMENTO_APROVADO -> "O pagamento do pedido no valor de " + total + " foi aprovado.";
            case PAGAMENTO_RECUSADO -> "Não foi possível aprovar o pagamento do pedido no valor de " + total
                    + ". Você pode tentar novamente pela sua conta.";
            case PEDIDO_ENVIADO -> "Seu pedido foi enviado e está a caminho.";
            case PEDIDO_ENTREGUE -> "Seu pedido consta como entregue.";
        };
        return Mail.withText(mensagem.pedido().emailCliente(), assunto,
                saudacao + "\n\n" + detalhe + "\n\nGambito Store");
    }
}
