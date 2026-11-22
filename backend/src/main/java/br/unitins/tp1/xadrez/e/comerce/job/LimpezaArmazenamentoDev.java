package br.unitins.tp1.xadrez.e.comerce.job;

import java.time.Duration;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.service.ReconciliacaoArmazenamentoService;
import io.quarkus.runtime.LaunchMode;
import io.quarkus.runtime.StartupEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;

/**
 * No dev o banco é drop-and-create: a cada subida a tabela imagem zera e os
 * arquivos do bucket ficam soltos. Aqui roda a MESMA reconciliação, com idade
 * mínima zero (não há upload em andamento durante o boot). Não esvazia o
 * bucket: só apaga o que não tem registro (o import.sql já rodou).
 *
 * Proteção dupla para nunca rodar fora do dev: o LaunchMode precisa ser
 * DEVELOPMENT E app.s3.limpar-ao-iniciar precisa ser true (só no %dev).
 */
@ApplicationScoped
public class LimpezaArmazenamentoDev {

    private static final Logger LOG = Logger.getLogger(LimpezaArmazenamentoDev.class);

    @Inject
    ReconciliacaoArmazenamentoService reconciliacao;

    @ConfigProperty(name = "app.s3.limpar-ao-iniciar", defaultValue = "false")
    boolean limparAoIniciar;

    void aoIniciar(@Observes StartupEvent evento) {
        executarSePermitido(LaunchMode.current());
    }

    /** Separado do observer para o teste conferir a regra com qualquer LaunchMode. */
    boolean executarSePermitido(LaunchMode modo) {
        if (!deveLimpar(modo, limparAoIniciar)) {
            return false;
        }
        try {
            reconciliacao.reconciliar(Duration.ZERO);
        } catch (RuntimeException e) {
            // Garage fora do ar no dev não impede a aplicação de subir.
            LOG.warnf("Limpeza do armazenamento ao iniciar não rodou (storage indisponível?): %s",
                    e.getClass().getSimpleName());
        }
        return true;
    }

    static boolean deveLimpar(LaunchMode modo, boolean habilitada) {
        return modo == LaunchMode.DEVELOPMENT && habilitada;
    }
}
