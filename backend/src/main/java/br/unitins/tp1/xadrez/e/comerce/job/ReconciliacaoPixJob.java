package br.unitins.tp1.xadrez.e.comerce.job;

import java.time.OffsetDateTime;

import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.pix.NotificacaoPixService;
import io.quarkus.scheduler.Scheduled;
import io.quarkus.scheduler.Scheduled.ConcurrentExecution;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/** A cada app.pix.reconciliacao.interval, consulta no Mercado Pago os Pix ainda pendentes. */
@ApplicationScoped
public class ReconciliacaoPixJob {

    private static final Logger LOG = Logger.getLogger(ReconciliacaoPixJob.class);

    @Inject
    NotificacaoPixService notificacaoPixService;

    @Scheduled(identity = "reconciliacao-pix-mercadopago", every = "{app.pix.reconciliacao.interval}",
            concurrentExecution = ConcurrentExecution.SKIP)
    void executar() {
        int atualizados = notificacaoPixService.reconciliar(OffsetDateTime.now());
        if (atualizados > 0) {
            LOG.infof("Reconciliação Pix: %d pagamento(s) atualizado(s)", atualizados);
        }
    }
}
