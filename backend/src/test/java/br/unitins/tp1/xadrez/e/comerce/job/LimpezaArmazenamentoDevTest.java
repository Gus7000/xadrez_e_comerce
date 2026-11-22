package br.unitins.tp1.xadrez.e.comerce.job;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.service.ReconciliacaoArmazenamentoService;
import io.quarkus.runtime.LaunchMode;
import jakarta.ws.rs.ServiceUnavailableException;

/** Regra "só no dev" da limpeza ao iniciar, sem subir o Quarkus. */
class LimpezaArmazenamentoDevTest {

    @Test
    void soLimpaEmDevComAFlagLigada() {
        assertTrue(LimpezaArmazenamentoDev.deveLimpar(LaunchMode.DEVELOPMENT, true));
        assertFalse(LimpezaArmazenamentoDev.deveLimpar(LaunchMode.DEVELOPMENT, false));
        // Mesmo com a flag ligada por engano, fora do dev não roda.
        assertFalse(LimpezaArmazenamentoDev.deveLimpar(LaunchMode.TEST, true));
        assertFalse(LimpezaArmazenamentoDev.deveLimpar(LaunchMode.NORMAL, true));
    }

    @Test
    void garageForaDoArNoDevSoLogaENaoImpedeASubida() {
        LimpezaArmazenamentoDev limpeza = new LimpezaArmazenamentoDev();
        limpeza.reconciliacao = mock(ReconciliacaoArmazenamentoService.class);
        limpeza.limparAoIniciar = true;
        when(limpeza.reconciliacao.reconciliar(any(Duration.class))).thenThrow(new ServiceUnavailableException());

        assertDoesNotThrow(() -> limpeza.executarSePermitido(LaunchMode.DEVELOPMENT));
        verify(limpeza.reconciliacao).reconciliar(Duration.ZERO);
    }

    @Test
    void foraDoDevNaoChamaAReconciliacao() {
        LimpezaArmazenamentoDev limpeza = new LimpezaArmazenamentoDev();
        limpeza.reconciliacao = mock(ReconciliacaoArmazenamentoService.class);
        limpeza.limparAoIniciar = true;

        assertFalse(limpeza.executarSePermitido(LaunchMode.NORMAL));
        assertFalse(limpeza.executarSePermitido(LaunchMode.TEST));
        verify(limpeza.reconciliacao, never()).reconciliar(any(Duration.class));
    }
}
