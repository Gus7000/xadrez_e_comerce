package br.unitins.tp1.xadrez.e.comerce.mensageria;

import io.quarkus.qute.CheckedTemplate;
import io.quarkus.qute.TemplateInstance;

/**
 * Templates type-safe dos e-mails de pedido: src/main/resources/templates/emails/{metodo}.html e .txt
 * (as duas variantes compartilham o mesmo id; quem renderiza escolhe a variante).
 * O layout comum fica em emails/base.html e emails/base.txt.
 */
@CheckedTemplate(basePath = "emails")
public final class EmailPedidoTemplates {

    private EmailPedidoTemplates() {
    }

    public static native TemplateInstance pedidoCriado(EmailPedidoVisao pedido);

    public static native TemplateInstance pagamentoAprovado(EmailPedidoVisao pedido);

    public static native TemplateInstance pagamentoRecusado(EmailPedidoVisao pedido);

    public static native TemplateInstance pedidoEnviado(EmailPedidoVisao pedido);

    public static native TemplateInstance pedidoEntregue(EmailPedidoVisao pedido);
}
