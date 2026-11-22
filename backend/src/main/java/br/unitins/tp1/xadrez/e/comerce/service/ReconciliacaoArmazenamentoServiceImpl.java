package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.DTO.ReconciliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.repository.ImagemRepository;
import br.unitins.tp1.xadrez.e.comerce.service.ArmazenamentoService.ObjetoArmazenado;
import io.quarkus.narayana.jta.QuarkusTransaction;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * Compara o bucket com a tabela imagem e apaga os objetos sem registro.
 *
 * Ordem pensada para não apagar upload recém-confirmado: o bucket é listado
 * ANTES de ler as chaves do banco (o upload grava o objeto e depois o
 * registro), e cada lote é conferido de novo no banco logo antes do delete.
 * Sem @Transactional: as transações são curtas e não seguram conexão
 * enquanto o S3 responde.
 */
@ApplicationScoped
public class ReconciliacaoArmazenamentoServiceImpl implements ReconciliacaoArmazenamentoService {

    private static final Logger LOG = Logger.getLogger(ReconciliacaoArmazenamentoServiceImpl.class);

    /** Chaves por chamada de exclusão (cada lote é reconferido no banco antes). */
    static final int TAMANHO_LOTE = 100;

    @Inject
    ArmazenamentoService armazenamento;

    @Inject
    ImagemRepository imagemRepository;

    @ConfigProperty(name = "app.s3.reconciliacao.max-por-execucao", defaultValue = "500")
    int maxPorExecucao;

    @ConfigProperty(name = "app.s3.reconciliacao.idade-minima", defaultValue = "24h")
    Duration idadeMinimaPadrao;

    @Override
    public ReconciliacaoResponseDTO reconciliar() {
        return reconciliar(idadeMinimaPadrao);
    }

    // synchronized: job diário, limpeza do dev e rota do admin nunca rodam juntos.
    @Override
    public synchronized ReconciliacaoResponseDTO reconciliar(Duration idadeMinima) {
        if (idadeMinima == null || idadeMinima.isNegative()) {
            throw new IllegalArgumentException("Idade mínima deve ser zero ou positiva");
        }
        List<ObjetoArmazenado> objetos = armazenamento.listar();
        Set<String> comRegistro = QuarkusTransaction.requiringNew().call(imagemRepository::listarChaves);

        Instant limite = Instant.now().minus(idadeMinima);
        List<ObjetoArmazenado> soltos = objetos.stream()
                .filter(o -> !comRegistro.contains(o.chave()))
                .toList();
        // Sem data não dá para provar que é antigo: fica para depois.
        List<String> candidatos = soltos.stream()
                .filter(o -> o.modificadoEm() != null && !o.modificadoEm().isAfter(limite))
                .sorted(Comparator.comparing(ObjetoArmazenado::modificadoEm))
                .limit(Math.max(0, maxPorExecucao))
                .map(ObjetoArmazenado::chave)
                .toList();

        int apagados = 0;
        for (int i = 0; i < candidatos.size(); i += TAMANHO_LOTE) {
            List<String> lote = new ArrayList<>(candidatos.subList(i, Math.min(i + TAMANHO_LOTE, candidatos.size())));
            Set<String> ganharamRegistro = QuarkusTransaction.requiringNew()
                    .call(() -> imagemRepository.chavesExistentes(lote));
            lote.removeAll(ganharamRegistro);
            apagados += armazenamento.excluirVarios(lote);
        }

        ReconciliacaoResponseDTO resultado = new ReconciliacaoResponseDTO(objetos.size(), soltos.size() - apagados,
                apagados);
        LOG.infof("Reconciliação do armazenamento (idade mínima %s): verificados=%d, ignorados=%d, apagados=%d",
                idadeMinima, resultado.verificados(), resultado.ignorados(), resultado.apagados());
        return resultado;
    }
}
