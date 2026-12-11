package br.unitins.tp1.xadrez.e.comerce.avaliacao;

import java.math.BigDecimal;
import java.util.UUID;

import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;

/** Dados reais no H2 para os testes de avaliação (cada método na sua transação). */
@ApplicationScoped
public class AvaliacaoDados {

    @Inject
    EntityManager em;

    @Transactional
    public Usuario criarUsuario(String nome) {
        Usuario usuario = new Usuario();
        String kc = "kc-aval-" + UUID.randomUUID();
        usuario.setKeycloakId(kc);
        usuario.setEmail(kc + "@teste.com");
        usuario.setNome(nome);
        em.persist(usuario);
        return usuario;
    }

    @Transactional
    public Long criarJogo(String nome) {
        JogoXadrez jogo = new JogoXadrez();
        jogo.setNome(nome);
        jogo.setPreco(100);
        jogo.setDescricao("Conjunto de teste");
        jogo.setEstoqueDisponivel(5);
        em.persist(jogo);
        return jogo.getId();
    }

    /** Pedido do usuário com um item do conjunto, no status informado. */
    @Transactional
    public Long criarPedido(Long usuarioId, Long jogoId, PedidoStatus status) {
        Pedido pedido = new Pedido();
        pedido.setUsuario(em.find(Usuario.class, usuarioId));
        pedido.setStatus(status);
        pedido.setSubtotal(BigDecimal.TEN);
        pedido.setDesconto(BigDecimal.ZERO);
        pedido.setFrete(BigDecimal.ZERO);
        pedido.setTaxas(BigDecimal.ZERO);
        pedido.setValorTotal(BigDecimal.TEN);
        em.persist(pedido);
        PedidoItem item = new PedidoItem();
        item.setPedido(pedido);
        item.setJogo(em.find(JogoXadrez.class, jogoId));
        item.setJogoNome("Conjunto");
        item.setQuantidade(1);
        item.setPrecoUnitario(BigDecimal.TEN);
        em.persist(item);
        return pedido.getId();
    }

    /** Avaliação gravada direto (para montar média e distribuição sem passar pela API). */
    @Transactional
    public Long criarAvaliacao(Long usuarioId, Long jogoId, int nota, String comentario) {
        Avaliacao avaliacao = new Avaliacao();
        avaliacao.setUsuario(em.find(Usuario.class, usuarioId));
        avaliacao.setJogo(em.find(JogoXadrez.class, jogoId));
        avaliacao.setNota(nota);
        avaliacao.setComentario(comentario);
        em.persist(avaliacao);
        return avaliacao.getId();
    }

    /** Usuário com pedido ENTREGUE do conjunto e uma avaliação com a nota informada. */
    public Long avaliacaoDeComprador(String nome, Long jogoId, int nota) {
        Usuario usuario = criarUsuario(nome);
        criarPedido(usuario.getId(), jogoId, PedidoStatus.ENTREGUE);
        return criarAvaliacao(usuario.getId(), jogoId, nota, "Comentário de " + nome);
    }

    @Transactional
    public Avaliacao avaliacao(Long id) {
        Avaliacao avaliacao = em.find(Avaliacao.class, id);
        if (avaliacao != null) {
            em.detach(avaliacao);
        }
        return avaliacao;
    }

    @Transactional
    public long contarAvaliacoes(Long jogoId) {
        return em.createQuery("select count(a) from Avaliacao a where a.jogo.id = ?1", Long.class)
                .setParameter(1, jogoId).getSingleResult();
    }

    @Transactional
    public long contarAvaliacoesDoUsuario(Long usuarioId) {
        return em.createQuery("select count(a) from Avaliacao a where a.usuario.id = ?1", Long.class)
                .setParameter(1, usuarioId).getSingleResult();
    }
}
