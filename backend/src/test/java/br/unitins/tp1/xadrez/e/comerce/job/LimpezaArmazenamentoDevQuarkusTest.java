package br.unitins.tp1.xadrez.e.comerce.job;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import java.time.Duration;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.service.ArmazenamentoService;
import io.quarkus.runtime.LaunchMode;
import io.quarkus.scheduler.Scheduler;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;

/** No %test a limpeza do início e o job diário ficam desligados. */
@QuarkusTest
class LimpezaArmazenamentoDevQuarkusTest {

    @Inject
    LimpezaArmazenamentoDev limpeza;

    @Inject
    Scheduler scheduler;

    @InjectMock
    ArmazenamentoService armazenamento;

    @ConfigProperty(name = "app.s3.limpar-ao-iniciar")
    boolean limparAoIniciar;

    @ConfigProperty(name = "app.s3.reconciliacao.cron")
    String cron;

    @Test
    void limpezaDoInicioNaoRodaNoTeste() {
        assertEquals(LaunchMode.TEST, LaunchMode.current());
        assertFalse(limparAoIniciar);
        // Disparar o observer de novo no %test não toca no storage.
        assertFalse(limpeza.executarSePermitido(LaunchMode.current()));
        verify(armazenamento, never()).listar();
        verify(armazenamento, never()).excluirVarios(any());
    }

    @Test
    void jobDiarioDesligadoNoTeste() {
        assertEquals("off", cron);
        assertFalse(scheduler.getScheduledJobs().stream()
                .anyMatch(j -> "reconciliacao-armazenamento".equals(j.getId())));
    }
}
