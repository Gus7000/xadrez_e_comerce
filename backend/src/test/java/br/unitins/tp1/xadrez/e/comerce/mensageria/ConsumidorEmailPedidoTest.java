package br.unitins.tp1.xadrez.e.comerce.mensageria;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.service.PedidoEmailOutboxService;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;

class ConsumidorEmailPedidoTest {

    private Mailer mailer;
    private PedidoEmailOutboxService outboxService;
    private ConsumidorEmailPedido consumidor;

    @BeforeEach
    void setUp() {
        mailer = mock(Mailer.class);
        outboxService = mock(PedidoEmailOutboxService.class);
        consumidor = new ConsumidorEmailPedido(new ObjectMapper(), mailer, outboxService);
    }

    @Test
    void emailJaEnviadoNaoEEnviadoNovamente() {
        when(outboxService.emailEnviado(7L)).thenReturn(true);

        consumidor.consumir(mensagemValida());

        verify(mailer, never()).send(any(Mail.class));
        verify(outboxService, never()).registrarEmailEnviado(7L);
    }

    @Test
    void emailEnviadoMarcaEventoComoConcluido() {
        when(outboxService.emailEnviado(7L)).thenReturn(false);

        consumidor.consumir(mensagemValida());

        verify(mailer).send(any(Mail.class));
        verify(outboxService).registrarEmailEnviado(7L);
    }

    @Test
    void falhaSmtpFicaAgendadaParaNovaTentativa() {
        when(outboxService.emailEnviado(7L)).thenReturn(false);
        doThrow(new IllegalStateException("SMTP indisponível")).when(mailer).send(any(Mail.class));

        consumidor.consumir(mensagemValida());

        verify(outboxService).registrarFalhaNoEmail(7L, "SMTP indisponível");
        verify(outboxService, never()).registrarEmailEnviado(7L);
    }

    @Test
    void mensagemSemDestinatarioERejeitada() {
        String mensagem = """
                {"eventoId":7,"tipo":"PEDIDO_CRIADO","pedido":{"pedidoId":42,"emailCliente":"","nomeCliente":"Ana","valorTotal":100.00}}
                """;

        assertThrows(IllegalArgumentException.class, () -> consumidor.consumir(mensagem));

        verify(mailer, never()).send(any(Mail.class));
    }

    private String mensagemValida() {
        return """
                {"eventoId":7,"tipo":"PEDIDO_CRIADO","pedido":{"pedidoId":42,"emailCliente":"ana@example.com","nomeCliente":"Ana","valorTotal":100.00}}
                """;
    }
}
