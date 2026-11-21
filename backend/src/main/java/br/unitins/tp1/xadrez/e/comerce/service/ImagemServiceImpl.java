package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.model.DefaultEntity;
import br.unitins.tp1.xadrez.e.comerce.model.DonoImagem;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.repository.ImagemRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

/**
 * Banco e object storage não compartilham transação, então os métodos que
 * mexem nos dois (enviar/excluir) NÃO são @Transactional: abrem transações
 * curtas com {@link QuarkusTransaction} e coordenam o storage por fora.
 *
 * - enviar: grava o objeto primeiro; se o registro no banco falhar, apaga o
 *   objeto (não sobra arquivo órfão).
 * - excluir: remove do banco primeiro (commit) e só então apaga o objeto.
 *   Se o storage falhar depois do commit, o objeto fica órfão e é registrado
 *   em log com a chave para limpeza manual (o banco continua consistente).
 */
@ApplicationScoped
public class ImagemServiceImpl implements ImagemService {

    private static final Logger LOG = Logger.getLogger(ImagemServiceImpl.class);
    private static final String MSG_LIMITE = "Limite de " + MAX_IMAGENS_ATIVAS_POR_DONO
            + " imagens ativas atingido. Exclua uma imagem antes de enviar outra.";
    private static final int MAX_NOME_ORIGINAL = 255;

    @Inject
    EntityManager em;

    @Inject
    ImagemRepository imagemRepository;

    @Inject
    ArmazenamentoService armazenamento;

    @Inject
    ProcessadorImagem processador;

    @Override
    @Transactional
    public List<Imagem> listar(DonoImagem tipo, Long donoId) {
        return ativas(imagensDo(buscarDono(tipo, donoId, LockModeType.NONE)));
    }

    @Override
    public Imagem enviar(DonoImagem tipo, Long donoId, byte[] original, String nomeOriginal) {
        // 1) Checagem rápida antes do trabalho pesado: dono existe e há vaga.
        QuarkusTransaction.requiringNew().run(() -> verificarVaga(tipo, donoId));

        // 2) Validação e conversão (CPU), fora de transação.
        ImagemProcessada processada = processador.processar(original);

        // 3) Storage primeiro, com chave gerada no servidor.
        String chave = tipo.pasta() + "/" + donoId + "/" + UUID.randomUUID() + ".webp";
        armazenamento.enviar(chave, processada.bytes(), processada.contentType());

        // 4) Banco; se falhar (inclusive por outro upload ter ocupado a última
        // vaga nesse meio-tempo), desfaz o objeto do storage.
        try {
            return QuarkusTransaction.requiringNew()
                    .call(() -> registrar(tipo, donoId, chave, processada, nomeOriginal));
        } catch (RuntimeException e) {
            apagarDoStorageSemFalhar(chave, "upload não registrado no banco");
            throw e;
        }
    }

    @Override
    @Transactional
    public Imagem definirPrincipal(DonoImagem tipo, Long donoId, Long imagemId) {
        List<Imagem> imagens = imagensDo(buscarDono(tipo, donoId, LockModeType.PESSIMISTIC_WRITE));
        Imagem escolhida = buscarAtivaDoDono(imagens, imagemId);
        imagens.forEach(i -> i.setPrincipal(i == escolhida));
        return escolhida;
    }

    @Override
    public void excluir(DonoImagem tipo, Long donoId, Long imagemId) {
        // null = a imagem foi só desativada (fica no storage).
        String chaveParaApagar = QuarkusTransaction.requiringNew().call(() -> {
            List<Imagem> imagens = imagensDo(buscarDono(tipo, donoId, LockModeType.PESSIMISTIC_WRITE));
            Imagem imagem = buscarAtivaDoDono(imagens, imagemId);
            boolean eraPrincipal = imagem.isPrincipal();
            imagem.setPrincipal(false);

            String chave = null;
            if (deveDesativarEmVezDeExcluir(imagem)) {
                imagem.setAtiva(false);
            } else {
                imagens.remove(imagem);
                imagemRepository.delete(imagem);
                chave = imagem.getChave();
            }

            if (eraPrincipal) {
                ativas(imagens).stream().findFirst().ifPresent(proxima -> proxima.setPrincipal(true));
            }
            return chave;
        });

        // Só depois do commit: se o banco tivesse falhado, o arquivo continuaria lá.
        if (chaveParaApagar != null) {
            apagarDoStorageSemFalhar(chaveParaApagar, "imagem já removida do banco");
        }
    }

    /**
     * Ponto de extensão da regra G6 (outra tarefa): se a imagem estiver
     * referenciada por algum pedido (PedidoItem.imagem), ela deve ser apenas
     * DESATIVADA, para o histórico do pedido continuar exibindo a foto.
     *
     * TODO G6: consultar PedidoItem por esta imagem e devolver true quando houver.
     */
    boolean deveDesativarEmVezDeExcluir(Imagem imagem) {
        return false;
    }

    // Sem @Transactional: o download do storage não deve segurar conexão do banco.
    @Override
    public ConteudoImagem buscarConteudo(Long imagemId) {
        Imagem imagem = imagemRepository.findById(imagemId);
        if (imagem == null) {
            throw new NotFoundException("Imagem não encontrada");
        }
        return new ConteudoImagem(imagem, armazenamento.buscar(imagem.getChave()));
    }

    // ---------------------------------------------------------------- internos

    private void verificarVaga(DonoImagem tipo, Long donoId) {
        if (ativas(imagensDo(buscarDono(tipo, donoId, LockModeType.NONE))).size() >= MAX_IMAGENS_ATIVAS_POR_DONO) {
            throw new WebApplicationException(MSG_LIMITE, Response.Status.CONFLICT);
        }
    }

    private Imagem registrar(DonoImagem tipo, Long donoId, String chave, ImagemProcessada processada,
            String nomeOriginal) {
        // Trava o dono: dois uploads simultâneos não passam juntos do limite.
        List<Imagem> imagens = imagensDo(buscarDono(tipo, donoId, LockModeType.PESSIMISTIC_WRITE));
        List<Imagem> ativas = ativas(imagens);
        if (ativas.size() >= MAX_IMAGENS_ATIVAS_POR_DONO) {
            throw new WebApplicationException(MSG_LIMITE, Response.Status.CONFLICT);
        }

        Imagem imagem = new Imagem();
        imagem.setChave(chave);
        imagem.setNomeOriginal(limitar(nomeOriginal));
        imagem.setContentType(processada.contentType());
        imagem.setTamanhoBytes(processada.tamanhoBytes());
        imagem.setOrdem(imagens.stream().mapToInt(Imagem::getOrdem).max().orElse(0) + 1);
        imagem.setPrincipal(ativas.isEmpty());
        imagem.setAtiva(true);
        imagemRepository.persist(imagem);
        imagens.add(imagem);
        return imagem;
    }

    private DefaultEntity buscarDono(DonoImagem tipo, Long donoId, LockModeType lock) {
        DefaultEntity dono = donoId == null ? null : em.find(tipo.entidade(), donoId, lock);
        if (dono == null) {
            throw new NotFoundException(tipo.mensagemNaoEncontrado());
        }
        return dono;
    }

    private static List<Imagem> imagensDo(DefaultEntity dono) {
        return switch (dono) {
            case Tabuleiro t -> t.getImagens();
            case KitPeca k -> k.getImagens();
            case Relogio r -> r.getImagens();
            case JogoXadrez j -> j.getImagensAdicionais();
            default -> throw new IllegalArgumentException("Entidade sem imagens: " + dono.getClass().getSimpleName());
        };
    }

    private static List<Imagem> ativas(List<Imagem> imagens) {
        return imagens.stream()
                .filter(Imagem::isAtiva)
                .sorted(Comparator.comparingInt(Imagem::getOrdem))
                .toList();
    }

    /** 404 também quando a imagem existe mas é de outro dono (não revela qual). */
    private static Imagem buscarAtivaDoDono(List<Imagem> imagens, Long imagemId) {
        return imagens.stream()
                .filter(i -> i.isAtiva() && i.getId().equals(imagemId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Imagem não encontrada"));
    }

    private void apagarDoStorageSemFalhar(String chave, String motivo) {
        try {
            armazenamento.excluir(chave);
        } catch (RuntimeException e) {
            LOG.errorf("Objeto órfão no storage (%s), apagar manualmente: chave='%s' (%s)",
                    motivo, chave, e.getClass().getSimpleName());
        }
    }

    private static String limitar(String nome) {
        if (nome == null || nome.isBlank()) {
            return null;
        }
        String limpo = nome.strip();
        return limpo.length() > MAX_NOME_ORIGINAL ? limpo.substring(0, MAX_NOME_ORIGINAL) : limpo;
    }
}
