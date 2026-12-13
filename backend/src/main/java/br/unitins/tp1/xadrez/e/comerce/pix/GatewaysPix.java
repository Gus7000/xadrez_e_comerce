package br.unitins.tp1.xadrez.e.comerce.pix;

import java.math.BigDecimal;
import java.util.Optional;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;

/**
 * Escolhe o gateway Pix: o configurado (app.pix.gateway) para cobranças novas e, para
 * consultas e estornos, o que está gravado no próprio pagamento.
 */
@ApplicationScoped
public class GatewaysPix {

    private static final Logger LOG = Logger.getLogger(GatewaysPix.class);

    @Inject
    SimuladoGatewayPix simulado;

    @Inject
    MercadoPagoGatewayPix mercadoPago;

    @ConfigProperty(name = "app.pix.gateway", defaultValue = "simulado")
    String gatewayConfigurado;

    @ConfigProperty(name = "app.pix.valor-demo")
    Optional<String> valorDemo;

    @ConfigProperty(name = "mercadopago.webhook-secret")
    Optional<String> webhookSecret;

    /** Falha cedo: gateway desconhecido, ou Mercado Pago sem token (sem mostrar o valor). */
    void aoIniciar(@Observes StartupEvent evento) {
        GatewayPix atual = atual();
        valorDemo();
        if (atual == mercadoPago) {
            if (!mercadoPago.configurado()) {
                throw new IllegalStateException(
                        "app.pix.gateway=mercadopago exige mercadopago.access-token (MP_ACCESS_TOKEN), que está vazio.");
            }
            if (webhookSecret.filter(s -> !s.isBlank()).isEmpty()) {
                LOG.warn("MP_WEBHOOK_SECRET vazio: os webhooks do Mercado Pago serão recusados (401); "
                        + "só a reconciliação periódica atualizará os Pix.");
            }
            LOG.info("Pix: gateway Mercado Pago ativo" + (valorDemo().isPresent() ? " (valor de demonstração)" : ""));
        }
    }

    public GatewayPix atual() {
        String nome = gatewayConfigurado == null ? "" : gatewayConfigurado.trim().toLowerCase();
        return switch (nome) {
            case "simulado" -> simulado;
            case "mercadopago" -> mercadoPago;
            default -> throw new IllegalStateException(
                    "app.pix.gateway inválido: use 'simulado' ou 'mercadopago'.");
        };
    }

    /** Gateway que criou o pagamento (nulo/antigo = simulado). */
    public GatewayPix doPagamento(String nome) {
        return GatewayPix.MERCADOPAGO.equals(nome) ? mercadoPago : simulado;
    }

    /** Valor fixo cobrado no Pix (PIX_VALOR_DEMO), quando configurado. */
    public Optional<BigDecimal> valorDemo() {
        return valorDemo.map(String::trim).filter(v -> !v.isEmpty()).map(v -> {
            BigDecimal valor;
            try {
                valor = new BigDecimal(v.replace(',', '.'));
            } catch (NumberFormatException e) {
                throw new IllegalStateException("app.pix.valor-demo (PIX_VALOR_DEMO) não é um número.");
            }
            if (valor.signum() <= 0) {
                throw new IllegalStateException("app.pix.valor-demo (PIX_VALOR_DEMO) deve ser positivo.");
            }
            return MoneyUtil.scale(valor);
        });
    }

    /** Valor a cobrar, sempre calculado no servidor: valor de demonstração ou o total. */
    public BigDecimal valorACobrar(BigDecimal total) {
        return calcularValor(total, valorDemo());
    }

    static BigDecimal calcularValor(BigDecimal total, Optional<BigDecimal> demo) {
        return MoneyUtil.scale(demo.orElse(total));
    }
}
