package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import br.unitins.tp1.xadrez.e.comerce.DTO.ReconciliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.service.ArmazenamentoService.ObjetoArmazenado;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

/**
 * Reconciliação bucket x tabela imagem, com o storage mockado e o banco (H2) real.
 * Config de teste: idade mínima padrão 24h e no máximo 500 por execução.
 */
@QuarkusTest
class ReconciliacaoArmazenamentoServiceTest {

    private static final Instant ANTIGO = Instant.now().minus(Duration.ofDays(3));
    private static final Instant RECENTE = Instant.now().minus(Duration.ofMinutes(10));

    @InjectMock
    ArmazenamentoService armazenamento;

    @Inject
    ReconciliacaoArmazenamentoService reconciliacao;

    @Inject
    EntityManager em;

    @BeforeEach
    void limpar() {
        reset(armazenamento);
        // O mock "apaga" tudo o que recebe.
        when(armazenamento.excluirVarios(anyCollection())).thenAnswer(i -> ((Collection<?>) i.getArgument(0)).size());
        QuarkusTransaction.requiringNew().run(() -> {
            // O H2 é compartilhado entre as classes de teste: solta as referências a imagem
            // deixadas por outros testes (retrato de pedido e foto de perfil) antes de apagar.
            em.createNativeQuery("delete from pedido_item where pedido_id is null").executeUpdate();
            em.createNativeQuery("update usuario set id_foto = null").executeUpdate();
            for (String tabela : new String[] { "tabuleiro_imagem", "kit_peca_imagem", "relogio_imagem",
                    "jogo_xadrez_imagem" }) {
                em.createNativeQuery("delete from " + tabela).executeUpdate();
            }
            em.createNativeQuery("delete from imagem").executeUpdate();
        });
    }

    @Test
    void apagaSoObjetoSemRegistroEAntigo() {
        registrar("tabuleiros/1/ativa.webp", true);
        registrar("tabuleiros/1/desativada.webp", false);
        when(armazenamento.listar()).thenReturn(List.of(
                new ObjetoArmazenado("tabuleiros/1/ativa.webp", ANTIGO),
                new ObjetoArmazenado("tabuleiros/1/desativada.webp", ANTIGO),
                new ObjetoArmazenado("tabuleiros/1/solto-antigo.webp", ANTIGO),
                new ObjetoArmazenado("tabuleiros/1/solto-recente.webp", RECENTE)));

        ReconciliacaoResponseDTO r = reconciliacao.reconciliar();

        assertEquals(new ReconciliacaoResponseDTO(4, 1, 1), r);
        assertEquals(Set.of("tabuleiros/1/solto-antigo.webp"), apagadas());
    }

    @Test
    void comIdadeZeroNaoApagaImagemDesativadaNemComRegistro() {
        registrar("kits/2/ativa.webp", true);
        registrar("kits/2/desativada.webp", false);
        when(armazenamento.listar()).thenReturn(List.of(
                new ObjetoArmazenado("kits/2/ativa.webp", ANTIGO),
                new ObjetoArmazenado("kits/2/desativada.webp", RECENTE)));

        ReconciliacaoResponseDTO r = reconciliacao.reconciliar(Duration.ZERO);

        assertEquals(new ReconciliacaoResponseDTO(2, 0, 0), r);
        verify(armazenamento, never()).excluirVarios(anyCollection());
    }

    @Test
    void naoApagaObjetoRecenteSemRegistro() {
        when(armazenamento.listar()).thenReturn(List.of(new ObjetoArmazenado("relogios/3/upload.webp", RECENTE)));

        ReconciliacaoResponseDTO r = reconciliacao.reconciliar(Duration.ofHours(1));

        assertEquals(new ReconciliacaoResponseDTO(1, 1, 0), r);
        verify(armazenamento, never()).excluirVarios(anyCollection());
    }

    @Test
    void idadeZeroApagaSoltoRecente() {
        when(armazenamento.listar()).thenReturn(List.of(new ObjetoArmazenado("relogios/3/upload.webp", RECENTE)));

        assertEquals(new ReconciliacaoResponseDTO(1, 0, 1), reconciliacao.reconciliar(Duration.ZERO));
        assertEquals(Set.of("relogios/3/upload.webp"), apagadas());
    }

    @Test
    void respeitaLimitePorExecucaoApagandoOsMaisAntigosEmLotes() {
        // 600 soltos; o i-ésimo tem i minutos a mais que o mais antigo.
        Instant base = Instant.now().minus(Duration.ofDays(30));
        List<ObjetoArmazenado> objetos = IntStream.range(0, 600)
                .mapToObj(i -> new ObjetoArmazenado("conjuntos/9/" + i + ".webp", base.plus(Duration.ofMinutes(i))))
                .toList();
        List<ObjetoArmazenado> embaralhados = new ArrayList<>(objetos);
        java.util.Collections.reverse(embaralhados);
        when(armazenamento.listar()).thenReturn(embaralhados);

        ReconciliacaoResponseDTO r = reconciliacao.reconciliar();

        assertEquals(new ReconciliacaoResponseDTO(600, 100, 500), r);
        verify(armazenamento, times(500 / ReconciliacaoArmazenamentoServiceImpl.TAMANHO_LOTE))
                .excluirVarios(anyCollection());
        Set<String> esperadas = new HashSet<>();
        objetos.subList(0, 500).forEach(o -> esperadas.add(o.chave()));
        assertEquals(esperadas, apagadas());
    }

    @Test
    void objetoQueSumiuAntesDeApagarNaoDaErro() {
        when(armazenamento.listar()).thenReturn(List.of(new ObjetoArmazenado("tabuleiros/1/sumiu.webp", ANTIGO)));
        // O storage diz que não removeu nada (o objeto já não estava lá).
        when(armazenamento.excluirVarios(anyCollection())).thenReturn(0);

        assertEquals(new ReconciliacaoResponseDTO(1, 1, 0), reconciliacao.reconciliar());
    }

    @Test
    void bucketVazioNaoFazNada() {
        when(armazenamento.listar()).thenReturn(List.of());

        assertEquals(new ReconciliacaoResponseDTO(0, 0, 0), reconciliacao.reconciliar(Duration.ZERO));
        verify(armazenamento, never()).excluirVarios(any());
    }

    // ------------------------------------------------------------- apoio

    @SuppressWarnings("unchecked")
    private Set<String> apagadas() {
        ArgumentCaptor<Collection<String>> captor = ArgumentCaptor.forClass(Collection.class);
        verify(armazenamento, org.mockito.Mockito.atLeastOnce()).excluirVarios(captor.capture());
        Set<String> todas = new HashSet<>();
        captor.getAllValues().forEach(todas::addAll);
        return todas;
    }

    private void registrar(String chave, boolean ativa) {
        QuarkusTransaction.requiringNew().run(() -> {
            Imagem imagem = new Imagem();
            imagem.setChave(chave);
            imagem.setContentType("image/webp");
            imagem.setTamanhoBytes(10);
            imagem.setOrdem(0);
            imagem.setPrincipal(ativa);
            imagem.setAtiva(ativa);
            em.persist(imagem);
        });
    }
}
