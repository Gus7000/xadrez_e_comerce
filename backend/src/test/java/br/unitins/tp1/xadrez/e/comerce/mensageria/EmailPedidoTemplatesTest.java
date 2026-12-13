package br.unitins.tp1.xadrez.e.comerce.mensageria;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.model.PedidoEmailOutbox;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoEmailOutboxRepository;
import br.unitins.tp1.xadrez.e.comerce.service.PedidoEmailOutboxService;
import io.quarkus.mailer.Attachment;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;

/**
 * Renderiza os e-mails de pedido com os templates Qute reais e grava a pré-visualização em
 * target/emails-preview/ (abra os .html no navegador).
 */
@QuarkusTest
class EmailPedidoTemplatesTest {

    /** Limite a partir do qual o Gmail corta a mensagem ("[Mensagem cortada]"). */
    private static final int LIMITE_HTML_BYTES = 102 * 1024;
    private static final String CID_LOGO = "cid:" + MontadorEmailPedido.LOGO_CID;
    private static final Path PREVIEW = Path.of("target", "emails-preview");

    @Inject
    MontadorEmailPedido montador;

    @Inject
    ConsumidorEmailPedido consumidor;

    @Inject
    PedidoEmailOutboxService outboxService;

    @Inject
    PedidoEmailOutboxRepository outboxRepository;

    @Inject
    ObjectMapper objectMapper;

    @Inject
    MockMailbox mailbox;

    @BeforeEach
    void limparCaixa() {
        mailbox.clear();
    }

    @Test
    void cincoTemplatesRenderizamComDadosDeExemploEGravamPreview() throws Exception {
        Files.createDirectories(PREVIEW);

        for (EventoPedidoEmailTipo tipo : EventoPedidoEmailTipo.values()) {
            MontadorEmailPedido.EmailRenderizado email =
                    montador.renderizar(new MensagemPedidoEmail(1L, tipo, dadosCompletos()));

            Path html = PREVIEW.resolve(nomeArquivo(tipo) + ".html");
            Files.writeString(html, email.html(), StandardCharsets.UTF_8);
            Files.writeString(PREVIEW.resolve(nomeArquivo(tipo) + ".txt"), email.texto(), StandardCharsets.UTF_8);

            long bytes = Files.size(html);
            assertTrue(bytes < LIMITE_HTML_BYTES, tipo + ": HTML com " + bytes + " bytes");
            assertTrue(email.html().contains("src=\"" + CID_LOGO + "\""), tipo + ": sem a logo por cid");
            assertTrue(email.html().contains("lang=\"pt-BR\""), tipo + ": sem lang pt-BR");
            assertTrue(email.html().contains("href=\"http://localhost:4200/conta/pedidos/1042\""),
                    tipo + ": sem o link do pedido");
            assertTrue(email.texto().contains("http://localhost:4200/conta/pedidos/1042"), tipo + ": texto sem link");
            assertFalse(email.texto().contains("<"), tipo + ": texto com HTML");
            assertTrue(email.html().contains("Olá, Ana Souza,"), tipo + ": sem saudação");
        }

        String criado = Files.readString(PREVIEW.resolve("pedido-criado.html"));
        assertTrue(criado.contains("Conjunto Clube Staunton"));
        assertTrue(criado.contains("Subtotal"));
        assertTrue(criado.contains("Desconto"));
        assertTrue(criado.contains("00020126580014br.gov.bcb.pix"), "sem o código Pix");
        assertTrue(criado.contains("Ver meu pedido"));
        assertTrue(Files.readString(PREVIEW.resolve("pagamento-recusado.html")).contains("Tentar outro pagamento"));
        assertTrue(Files.readString(PREVIEW.resolve("pedido-enviado.html")).contains("Palmas/TO"));
        assertTrue(Files.readString(PREVIEW.resolve("pedido-entregue.html")).contains("Avaliar minha compra"));
    }

    @Test
    void assuntosContinuamOsMesmos() {
        assertEquals("Recebemos seu pedido #1042", assunto(EventoPedidoEmailTipo.PEDIDO_CRIADO));
        assertEquals("Pagamento aprovado para o pedido #1042", assunto(EventoPedidoEmailTipo.PAGAMENTO_APROVADO));
        assertEquals("Pagamento recusado para o pedido #1042", assunto(EventoPedidoEmailTipo.PAGAMENTO_RECUSADO));
        assertEquals("Seu pedido #1042 foi enviado", assunto(EventoPedidoEmailTipo.PEDIDO_ENVIADO));
        assertEquals("Seu pedido #1042 foi entregue", assunto(EventoPedidoEmailTipo.PEDIDO_ENTREGUE));
    }

    @Test
    void mensagemAntigaSemCamposNovosMostraSoOTotal() throws Exception {
        Files.createDirectories(PREVIEW);
        PedidoEmailDados antigo = new PedidoEmailDados(1042L, "ana@example.com", null, new BigDecimal("349.90"));

        for (EventoPedidoEmailTipo tipo : EventoPedidoEmailTipo.values()) {
            MontadorEmailPedido.EmailRenderizado email = montador.renderizar(new MensagemPedidoEmail(1L, tipo, antigo));
            Files.writeString(PREVIEW.resolve("antigo-" + nomeArquivo(tipo) + ".html"), email.html(),
                    StandardCharsets.UTF_8);

            assertTrue(email.html().contains("Olá,"), tipo + ": sem saudação genérica");
            assertFalse(email.html().contains("Subtotal"), tipo + ": mostrou subtotal sem dados");
            assertFalse(email.html().contains("Pague com Pix"), tipo + ": mostrou Pix sem código");
            assertTrue(email.html().contains(CID_LOGO));
        }
        String criado = montador.renderizar(
                new MensagemPedidoEmail(1L, EventoPedidoEmailTipo.PEDIDO_CRIADO, antigo)).html();
        assertTrue(criado.contains("349,90"), "sem o total");
        assertFalse(criado.contains("Resumo do pedido"), "mostrou a tabela de itens sem itens");
        String enviado = montador.renderizar(
                new MensagemPedidoEmail(1L, EventoPedidoEmailTipo.PEDIDO_ENVIADO, antigo)).html();
        assertTrue(enviado.contains("endereço informado na compra"));
    }

    @Test
    void payloadAntigoNoOutboxEEnviadoComHtmlTextoELogoInline() throws Exception {
        String email = "antigo." + UUID.randomUUID() + "@example.com";
        // Exatamente o JSON que a versão anterior gravava no outbox.
        String payloadAntigo = "{\"pedidoId\":777,\"emailCliente\":\"" + email
                + "\",\"nomeCliente\":\"Bruno\",\"valorTotal\":199.90}";
        Long eventoId = QuarkusTransaction.requiringNew().call(() -> {
            PedidoEmailOutbox evento = new PedidoEmailOutbox();
            evento.setPedidoId(777L);
            evento.setTipoEvento(EventoPedidoEmailTipo.PAGAMENTO_APROVADO);
            evento.setPayload(payloadAntigo);
            evento.setProximaTentativaEm(LocalDateTime.now());
            outboxRepository.persist(evento);
            return evento.getId();
        });

        // Mesmo caminho do outbox: lê o payload, monta a mensagem e o publicador a serializa.
        MensagemPedidoEmail mensagem = new MensagemPedidoEmail(eventoId, EventoPedidoEmailTipo.PAGAMENTO_APROVADO,
                objectMapper.readValue(payloadAntigo, PedidoEmailDados.class));
        consumidor.consumir(objectMapper.writeValueAsString(mensagem));

        List<Mail> enviados = mailbox.getMailsSentTo(email);
        assertEquals(1, enviados.size());
        Mail enviado = enviados.get(0);
        assertEquals("Pagamento aprovado para o pedido #777", enviado.getSubject());
        assertNotNull(enviado.getHtml());
        assertNotNull(enviado.getText());
        assertTrue(enviado.getHtml().contains("Olá, Bruno,"));
        assertTrue(enviado.getHtml().contains("199,90"));
        assertTrue(enviado.getText().contains("199,90"));
        Attachment logo = enviado.getAttachments().get(0);
        assertTrue(logo.isInlineAttachment());
        assertEquals("<" + MontadorEmailPedido.LOGO_CID + ">", logo.getContentId());
        assertEquals("image/png", logo.getContentType());
        assertNotNull(outboxService.buscarPorId(eventoId).getEmailEnviadoEm());
    }

    private String assunto(EventoPedidoEmailTipo tipo) {
        return montador.renderizar(new MensagemPedidoEmail(1L, tipo, dadosCompletos())).assunto();
    }

    private static String nomeArquivo(EventoPedidoEmailTipo tipo) {
        return tipo.name().toLowerCase().replace('_', '-');
    }

    private static PedidoEmailDados dadosCompletos() {
        return new PedidoEmailDados(
                1042L,
                "ana@example.com",
                "Ana Souza",
                new BigDecimal("1173.80"),
                List.of(
                        new PedidoEmailDados.Item("Conjunto Clube Staunton", 1, new BigDecimal("689.90")),
                        new PedidoEmailDados.Item("Conjunto Escolar com relógio digital", 2,
                                new BigDecimal("249.95"))),
                new BigDecimal("1189.80"),
                new BigDecimal("50.00"),
                new BigDecimal("34.00"),
                new BigDecimal("0.00"),
                "PIX",
                "00020126580014br.gov.bcb.pix0136a1b2c3d4-e5f6-7890-abcd-ef1234567890520400005303986"
                        + "54071173.805802BR5913GAMBITO STORE6006PALMAS62070503***6304ABCD",
                new PedidoEmailDados.Endereco("Ana Souza", "Quadra 104 Norte, Rua NE 5", "12", "Apto 301",
                        "Plano Diretor Norte", "Palmas", "TO", "77006-020"));
    }
}
