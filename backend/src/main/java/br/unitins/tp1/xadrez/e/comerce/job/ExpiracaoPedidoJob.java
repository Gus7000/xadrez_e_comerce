package br.unitins.tp1.xadrez.e.comerce.job;

import java.time.LocalDateTime;

import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.service.PedidoService;
import io.quarkus.scheduler.Scheduled;
import io.quarkus.scheduler.Scheduled.ConcurrentExecution;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

@ApplicationScoped
public class ExpiracaoPedidoJob {

    private static final Logger LOG = Logger.getLogger(ExpiracaoPedidoJob.class);

    @Inject
    PedidoService pedidoService;

    @Scheduled(identity = "expiracao-pedidos-nao-pagos", every = "{app.pedidos.expiracao.interval}",
            concurrentExecution = ConcurrentExecution.SKIP)
    void executar() {
        int expirados = pedidoService.expirarPedidosNaoPagos(LocalDateTime.now());
        if (expirados > 0) {
            LOG.infof("Pedidos não pagos expirados: %d", expirados);
        }
    }
}
