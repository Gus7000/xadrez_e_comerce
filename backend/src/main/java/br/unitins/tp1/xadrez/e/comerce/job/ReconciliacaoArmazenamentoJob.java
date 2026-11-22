package br.unitins.tp1.xadrez.e.comerce.job;

import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.service.ReconciliacaoArmazenamentoService;
import io.quarkus.scheduler.Scheduled;
import io.quarkus.scheduler.Scheduled.ConcurrentExecution;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * Job diário que apaga arquivos soltos do bucket (cron em
 * app.s3.reconciliacao.cron; "off" no %test). Usa a idade mínima configurada
 * para não pegar upload em andamento.
 */
@ApplicationScoped
public class ReconciliacaoArmazenamentoJob {

    private static final Logger LOG = Logger.getLogger(ReconciliacaoArmazenamentoJob.class);

    @Inject
    ReconciliacaoArmazenamentoService reconciliacao;

    @Scheduled(identity = "reconciliacao-armazenamento", cron = "{app.s3.reconciliacao.cron}",
            concurrentExecution = ConcurrentExecution.SKIP)
    void executar() {
        try {
            reconciliacao.reconciliar();
        } catch (RuntimeException e) {
            // Storage fora do ar não derruba nada: tenta de novo na próxima execução.
            LOG.warnf("Reconciliação diária do armazenamento falhou: %s", e.getClass().getSimpleName());
        }
    }
}
