package br.unitins.tp1.xadrez.e.comerce.mensageria;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.quarkus.mailer.Mail;
import io.quarkus.qute.TemplateInstance;
import io.quarkus.qute.Variant;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * Monta o e-mail de um evento de pedido: HTML + texto (multipart/alternative) com a logo
 * anexada inline e referenciada por cid: (o site nem sempre está no ar para servir imagem).
 * Só monta: envio, idempotência e retentativas continuam no ConsumidorEmailPedido/outbox.
 */
@ApplicationScoped
public class MontadorEmailPedido {

    /** Content-ID da logo; o HTML usa src="cid:" + LOGO_CID. */
    public static final String LOGO_CID = "logo-gambito@gambito.store";
    private static final String LOGO_RECURSO = "email-assets/logo-gambito.png";
    private static final String LOGO_NOME = "logo-gambito.png";

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private final String publicUrl;
    private final byte[] logo;

    @Inject
    public MontadorEmailPedido(@ConfigProperty(name = "app.public-url") String publicUrl) {
        this.publicUrl = publicUrl.endsWith("/") ? publicUrl.substring(0, publicUrl.length() - 1) : publicUrl;
        this.logo = lerLogo();
    }

    /** Assunto, HTML e texto já renderizados (também usado pelo teste de pré-visualização). */
    public record EmailRenderizado(String assunto, String html, String texto) {
    }

    public Mail montar(MensagemPedidoEmail mensagem) {
        EmailRenderizado email = renderizar(mensagem);
        return Mail.withHtml(mensagem.pedido().emailCliente(), email.assunto(), email.html())
                .setText(email.texto())
                .addInlineAttachment(LOGO_NOME, logo, "image/png", "<" + LOGO_CID + ">");
    }

    public EmailRenderizado renderizar(MensagemPedidoEmail mensagem) {
        EmailPedidoVisao visao = visao(mensagem);
        String html = template(mensagem.tipo(), visao)
                .setAttribute(TemplateInstance.SELECTED_VARIANT, Variant.forContentType(Variant.TEXT_HTML))
                .render();
        String texto = template(mensagem.tipo(), visao)
                .setAttribute(TemplateInstance.SELECTED_VARIANT, Variant.forContentType(Variant.TEXT_PLAIN))
                .render();
        return new EmailRenderizado(visao.assunto(), html, texto);
    }

    private static TemplateInstance template(EventoPedidoEmailTipo tipo, EmailPedidoVisao visao) {
        return switch (tipo) {
            case PEDIDO_CRIADO -> EmailPedidoTemplates.pedidoCriado(visao);
            case PAGAMENTO_APROVADO -> EmailPedidoTemplates.pagamentoAprovado(visao);
            case PAGAMENTO_RECUSADO -> EmailPedidoTemplates.pagamentoRecusado(visao);
            case PEDIDO_ENVIADO -> EmailPedidoTemplates.pedidoEnviado(visao);
            case PEDIDO_ENTREGUE -> EmailPedidoTemplates.pedidoEntregue(visao);
        };
    }

    EmailPedidoVisao visao(MensagemPedidoEmail mensagem) {
        PedidoEmailDados pedido = mensagem.pedido();
        String pedidoId = pedido.pedidoId().toString();
        String nome = pedido.nomeCliente() == null || pedido.nomeCliente().isBlank()
                ? null
                : pedido.nomeCliente().trim();

        // Assuntos iguais aos da versão em texto puro.
        String assunto = switch (mensagem.tipo()) {
            case PEDIDO_CRIADO -> "Recebemos seu pedido #" + pedidoId;
            case PAGAMENTO_APROVADO -> "Pagamento aprovado para o pedido #" + pedidoId;
            case PAGAMENTO_RECUSADO -> "Pagamento recusado para o pedido #" + pedidoId;
            case PEDIDO_ENVIADO -> "Seu pedido #" + pedidoId + " foi enviado";
            case PEDIDO_ENTREGUE -> "Seu pedido #" + pedidoId + " foi entregue";
        };
        String preheader = switch (mensagem.tipo()) {
            case PEDIDO_CRIADO -> "Seu pedido está aguardando o pagamento. Total: " + moeda(pedido.valorTotal()) + ".";
            case PAGAMENTO_APROVADO -> "Pagamento confirmado. Agora vamos preparar o envio do seu conjunto.";
            case PAGAMENTO_RECUSADO -> "Não conseguimos confirmar o pagamento. Você pode tentar outra forma.";
            case PEDIDO_ENVIADO -> "Seu conjunto saiu para entrega.";
            case PEDIDO_ENTREGUE -> "Seu pedido foi entregue. Obrigado por comprar na Gambito Store.";
        };
        String rotuloBotao = switch (mensagem.tipo()) {
            case PEDIDO_CRIADO -> "Ver meu pedido";
            case PAGAMENTO_APROVADO, PEDIDO_ENVIADO -> "Acompanhar pedido";
            case PAGAMENTO_RECUSADO -> "Tentar outro pagamento";
            case PEDIDO_ENTREGUE -> "Avaliar minha compra";
        };

        return new EmailPedidoVisao(
                assunto,
                preheader,
                nome == null ? "Olá," : "Olá, " + nome + ",",
                pedido.pedidoId(),
                publicUrl + "/conta/pedidos/" + pedidoId,
                rotuloBotao,
                LOGO_CID,
                itens(pedido.itens()),
                moedaOuNulo(pedido.subtotal()),
                temValor(pedido.desconto()) ? moeda(pedido.desconto()) : null,
                frete(pedido.frete()),
                moedaOuNulo(pedido.taxas()),
                moeda(pedido.valorTotal()),
                rotuloMetodo(pedido.metodoPagamento()),
                vazioParaNulo(pedido.codigoPix()),
                endereco(pedido.endereco()));
    }

    private static List<EmailPedidoVisao.Item> itens(List<PedidoEmailDados.Item> itens) {
        if (itens == null) {
            return List.of();
        }
        return itens.stream()
                .map(item -> new EmailPedidoVisao.Item(
                        item.nome(),
                        item.quantidade(),
                        moedaOuNulo(item.precoUnitario()),
                        item.precoUnitario() == null
                                ? null
                                : moeda(item.precoUnitario().multiply(BigDecimal.valueOf(item.quantidade())))))
                .toList();
    }

    private static List<String> endereco(PedidoEmailDados.Endereco endereco) {
        if (endereco == null) {
            return List.of();
        }
        List<String> linhas = new ArrayList<>();
        adicionar(linhas, endereco.destinatario());
        String rua = juntar(", ", endereco.rua(), endereco.numero());
        adicionar(linhas, juntar(" – ", rua, endereco.complemento()));
        adicionar(linhas, endereco.bairro());
        adicionar(linhas, juntar(" – ", juntar("/", endereco.cidade(), endereco.uf()),
                endereco.cep() == null ? null : "CEP " + endereco.cep()));
        return List.copyOf(linhas);
    }

    private static String juntar(String separador, String... partes) {
        List<String> preenchidas = new ArrayList<>();
        for (String parte : partes) {
            if (parte != null && !parte.isBlank()) {
                preenchidas.add(parte.trim());
            }
        }
        return preenchidas.isEmpty() ? null : String.join(separador, preenchidas);
    }

    private static void adicionar(List<String> linhas, String linha) {
        if (linha != null && !linha.isBlank()) {
            linhas.add(linha.trim());
        }
    }

    /** Mesmos rótulos do checkout (form-pagamento.ts). */
    private static String rotuloMetodo(String metodo) {
        if (metodo == null) {
            return null;
        }
        return switch (metodo) {
            case "PIX" -> "Pix";
            case "BOLETO" -> "Boleto";
            case "CARTAO_CREDITO" -> "Cartão de crédito";
            case "CARTAO_DEBITO" -> "Cartão de débito";
            default -> null;
        };
    }

    /** Como no resumo do checkout: frete zero aparece como "Grátis". */
    private static String frete(BigDecimal frete) {
        if (frete == null) {
            return null;
        }
        return temValor(frete) ? moeda(frete) : "Grátis";
    }

    private static boolean temValor(BigDecimal valor) {
        return valor != null && valor.signum() > 0;
    }

    private static String moedaOuNulo(BigDecimal valor) {
        return valor == null ? null : moeda(valor);
    }

    private static String moeda(BigDecimal valor) {
        return NumberFormat.getCurrencyInstance(PT_BR).format(valor);
    }

    private static String vazioParaNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private static byte[] lerLogo() {
        try (InputStream entrada = Thread.currentThread().getContextClassLoader().getResourceAsStream(LOGO_RECURSO)) {
            if (entrada == null) {
                throw new IllegalStateException("Logo dos e-mails não encontrada: " + LOGO_RECURSO);
            }
            return entrada.readAllBytes();
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível ler a logo dos e-mails", e);
        }
    }
}
