package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.model.DefaultEntity;
import br.unitins.tp1.xadrez.e.comerce.model.DonoImagem;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.ImagemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import io.quarkus.narayana.jta.QuarkusTransaction;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.transaction.Transactional.TxType;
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
 * - descartar (exclusão do dono): roda na transação de quem chama; os objetos
 *   são apagados por um observer AFTER_SUCCESS, ou seja, só depois do commit.
 *
 * Imagem usada como retrato em pedido (PedidoItem.imagem) nunca é apagada:
 * fica desativada (sai das listagens/galerias) e continua em /imagens/{id}.
 */
@ApplicationScoped
public class ImagemServiceImpl implements ImagemService {

    private static final Logger LOG = Logger.getLogger(ImagemServiceImpl.class);
    private static final String MSG_LIMITE = "Limite de " + MAX_IMAGENS_ATIVAS_POR_DONO
            + " imagens ativas atingido. Exclua uma imagem antes de enviar outra.";
    private static final int MAX_NOME_ORIGINAL = 255;
    static final String PASTA_USUARIOS = "usuarios";

    @Inject
    EntityManager em;

    @Inject
    ImagemRepository imagemRepository;

    @Inject
    ArmazenamentoService armazenamento;

    @Inject
    ProcessadorImagem processador;

    @Inject
    PedidoItemRepository pedidoItemRepository;

    @Inject
    Event<ObjetosParaApagar> objetosParaApagar;

    /** Chaves a apagar do storage quando a transação atual confirmar. */
    public record ObjetosParaApagar(List<String> chaves, String motivo) {
    }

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
     * Regra G6: imagem referenciada por algum pedido (PedidoItem.imagem) é só
     * DESATIVADA, para o histórico do pedido continuar exibindo a foto.
     */
    boolean deveDesativarEmVezDeExcluir(Imagem imagem) {
        return pedidoItemRepository.existePorImagem(imagem.getId());
    }

    @Override
    @Transactional(TxType.MANDATORY)
    public void descartar(Collection<Imagem> imagens) {
        List<Imagem> copia = List.copyOf(imagens);
        Set<Long> emPedidos = pedidoItemRepository.imagensEmPedidos(copia.stream().map(Imagem::getId).toList());

        List<String> chaves = new ArrayList<>();
        for (Imagem imagem : copia) {
            imagem.setPrincipal(false);
            if (emPedidos.contains(imagem.getId())) {
                imagem.setAtiva(false);
            } else {
                imagemRepository.delete(imagem);
                chaves.add(imagem.getChave());
            }
        }
        if (!chaves.isEmpty()) {
            objetosParaApagar.fire(new ObjetosParaApagar(chaves, "dono já removido do banco"));
        }
    }

    /** Só roda se a transação que descartou as imagens confirmar. */
    void apagarAposCommit(@Observes(during = TransactionPhase.AFTER_SUCCESS) ObjetosParaApagar evento) {
        evento.chaves().forEach(chave -> apagarDoStorageSemFalhar(chave, evento.motivo()));
    }

    // ---------------------------------------------------------- foto de usuário

    private record TrocaFoto(Imagem nova, String chaveAntiga) {
    }

    @Override
    public Imagem enviarFotoUsuario(Long usuarioId, byte[] original, String nomeOriginal) {
        ImagemProcessada processada = processador.processar(original);

        String chave = PASTA_USUARIOS + "/" + usuarioId + "/" + UUID.randomUUID() + ".webp";
        armazenamento.enviar(chave, processada.bytes(), processada.contentType());

        TrocaFoto troca;
        try {
            troca = QuarkusTransaction.requiringNew().call(() -> {
                Usuario usuario = buscarUsuario(usuarioId);
                Imagem antiga = usuario.getFoto();

                Imagem nova = novaImagem(chave, processada, nomeOriginal, 1, true);
                imagemRepository.persist(nova);
                usuario.setFoto(nova);

                String chaveAntiga = null;
                if (antiga != null) {
                    chaveAntiga = antiga.getChave();
                    imagemRepository.delete(antiga);
                }
                return new TrocaFoto(nova, chaveAntiga);
            });
        } catch (RuntimeException e) {
            apagarDoStorageSemFalhar(chave, "foto não registrada no banco");
            throw e;
        }

        if (troca.chaveAntiga() != null) {
            apagarDoStorageSemFalhar(troca.chaveAntiga(), "foto antiga já removida do banco");
        }
        return troca.nova();
    }

    @Override
    public void removerFotoUsuario(Long usuarioId) {
        String chave = QuarkusTransaction.requiringNew().call(() -> {
            Usuario usuario = buscarUsuario(usuarioId);
            Imagem foto = usuario.getFoto();
            if (foto == null) {
                return null;
            }
            usuario.setFoto(null);
            imagemRepository.delete(foto);
            return foto.getChave();
        });
        if (chave != null) {
            apagarDoStorageSemFalhar(chave, "foto já removida do banco");
        }
    }

    private Usuario buscarUsuario(Long usuarioId) {
        Usuario usuario = usuarioId == null ? null : em.find(Usuario.class, usuarioId, LockModeType.PESSIMISTIC_WRITE);
        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }
        return usuario;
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

        Imagem imagem = novaImagem(chave, processada, nomeOriginal,
                imagens.stream().mapToInt(Imagem::getOrdem).max().orElse(0) + 1, ativas.isEmpty());
        imagemRepository.persist(imagem);
        imagens.add(imagem);
        return imagem;
    }

    private static Imagem novaImagem(String chave, ImagemProcessada processada, String nomeOriginal, int ordem,
            boolean principal) {
        Imagem imagem = new Imagem();
        imagem.setChave(chave);
        imagem.setNomeOriginal(limitar(nomeOriginal));
        imagem.setContentType(processada.contentType());
        imagem.setTamanhoBytes(processada.tamanhoBytes());
        imagem.setOrdem(ordem);
        imagem.setPrincipal(principal);
        imagem.setAtiva(true);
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
        return Imagem.ativasEmOrdem(imagens);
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
