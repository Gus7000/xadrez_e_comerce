package br.unitins.tp1.xadrez.e.comerce.mensageria;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.service.PedidoEmailOutboxService;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;

class ConsumidorEmailPedidoTest {

    private Mailer mailer;
    private PedidoEmailOutboxService outboxService;
    private MontadorEmailPedido montador;
    private ConsumidorEmailPedido consumidor;

    @BeforeEach
    void setUp() {
        mailer = mock(Mailer.class);
        outboxService = mock(PedidoEmailOutboxService.class);
        // A renderização real (Qute) é coberta em EmailPedidoTemplatesTest, que roda no Quarkus.
        montador = mock(MontadorEmailPedido.class);
        when(montador.montar(any(MensagemPedidoEmail.class)))
                .thenReturn(Mail.withHtml("ana@example.com", "Assunto", "<p>Corpo</p>").setText("Corpo"));
        consumidor = new ConsumidorEmailPedido(new ObjectMapper(), mailer, outboxService, montador);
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

    @Test
    void mensagemAntigaSemCamposNovosContinuaSendoEnviada() {
        when(outboxService.emailEnviado(7L)).thenReturn(false);

        // Formato publicado antes dos itens/totais/endereço: só os quatro campos obrigatórios.
        consumidor.consumir(mensagemValida());

        ArgumentCaptor<MensagemPedidoEmail> captor = ArgumentCaptor.forClass(MensagemPedidoEmail.class);
        verify(montador).montar(captor.capture());
        PedidoEmailDados pedido = captor.getValue().pedido();
        assertEquals(42L, pedido.pedidoId());
        assertEquals(0, new java.math.BigDecimal("100.00").compareTo(pedido.valorTotal()));
        assertNull(pedido.itens());
        assertNull(pedido.subtotal());
        assertNull(pedido.metodoPagamento());
        assertNull(pedido.endereco());
        verify(mailer).send(any(Mail.class));
        verify(outboxService).registrarEmailEnviado(7L);
    }

    @Test
    void mensagemNovaComItensETotaisEDesserializada() {
        when(outboxService.emailEnviado(8L)).thenReturn(false);

        consumidor.consumir("""
                {"eventoId":8,"tipo":"PEDIDO_ENVIADO","pedido":{"pedidoId":43,"emailCliente":"ana@example.com",
                "nomeCliente":"Ana","valorTotal":110.00,"itens":[{"nome":"Conjunto Clube","quantidade":2,
                "precoUnitario":50.00}],"subtotal":100.00,"desconto":0.00,"frete":10.00,"taxas":0.00,
                "metodoPagamento":"PIX","endereco":{"rua":"Rua A","numero":"10","cidade":"Palmas","uf":"TO"}}}
                """);

        ArgumentCaptor<MensagemPedidoEmail> captor = ArgumentCaptor.forClass(MensagemPedidoEmail.class);
        verify(montador).montar(captor.capture());
        PedidoEmailDados pedido = captor.getValue().pedido();
        assertEquals(1, pedido.itens().size());
        assertEquals("Conjunto Clube", pedido.itens().get(0).nome());
        assertEquals("PIX", pedido.metodoPagamento());
        assertEquals("Palmas", pedido.endereco().cidade());
        verify(outboxService).registrarEmailEnviado(8L);
    }

    private String mensagemValida() {
        return """
                {"eventoId":7,"tipo":"PEDIDO_CRIADO","pedido":{"pedidoId":42,"emailCliente":"ana@example.com","nomeCliente":"Ana","valorTotal":100.00}}
                """;
    }
}
