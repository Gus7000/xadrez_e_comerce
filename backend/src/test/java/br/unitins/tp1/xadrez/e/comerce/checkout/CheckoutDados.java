package br.unitins.tp1.xadrez.e.comerce.checkout;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import br.unitins.tp1.xadrez.e.comerce.model.Cidade;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
import br.unitins.tp1.xadrez.e.comerce.model.Estado;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;

/**
 * Dados reais no H2 para os testes de checkout e perfil. Cada método roda na sua própria
 * transação, então as leituras sempre veem o que já foi gravado (inclusive UPDATE em massa).
 */
@ApplicationScoped
public class CheckoutDados {

    @Inject
    EntityManager em;

    /** Retrato do que a prévia/validação não podem alterar. */
    public record Retrato(long pedidos, long itens, long pagamentos, int estoque, int usosCupom) {
    }

    @Transactional
    public Usuario criarCliente(String keycloakId, boolean completo) {
        Usuario usuario = new Usuario();
        usuario.setKeycloakId(keycloakId);
        usuario.setEmail(keycloakId + "@teste.com");
        usuario.setNome("Cliente " + keycloakId);
        if (completo) {
            usuario.setCpf(novoCpf());
            usuario.setTelefone("63999990000");
        }
        em.persist(usuario);
        if (completo) {
            criarEnderecoNaTransacao(usuario);
            usuario.setCadastroCompleto(true);
        }
        return usuario;
    }

    @Transactional
    public Long criarEndereco(Long usuarioId) {
        return criarEnderecoNaTransacao(em.find(Usuario.class, usuarioId)).getId();
    }

    @Transactional
    public Long primeiroEndereco(Long usuarioId) {
        return em.createQuery("select e.id from Endereco e where e.usuario.id = ?1 order by e.id", Long.class)
                .setParameter(1, usuarioId).setMaxResults(1).getSingleResult();
    }

    private Endereco criarEnderecoNaTransacao(Usuario usuario) {
        Estado estado = new Estado();
        estado.setUf(String.valueOf((char) ('A' + ThreadLocalRandom.current().nextInt(26)))
                + (char) ('A' + ThreadLocalRandom.current().nextInt(26)));
        // uf é unique: reaproveita se já existir.
        Estado existente = em.createQuery("from Estado where uf = ?1", Estado.class)
                .setParameter(1, estado.getUf()).getResultStream().findFirst().orElse(null);
        if (existente != null) {
            estado = existente;
        } else {
            estado.setNome("Estado " + estado.getUf());
            em.persist(estado);
        }
        Cidade cidade = new Cidade();
        cidade.setNome("Palmas");
        cidade.setEstado(estado);
        em.persist(cidade);

        Endereco endereco = new Endereco();
        endereco.setUsuario(usuario);
        endereco.setRua("Quadra 104 Norte");
        endereco.setNumero("10");
        endereco.setBairro("Plano Diretor Norte");
        endereco.setCep("77006000");
        endereco.setCidade(cidade);
        endereco.setPrincipal(true);
        em.persist(endereco);
        return endereco;
    }

    @Transactional
    public Long criarJogo(String nome, double preco, int estoque) {
        JogoXadrez jogo = new JogoXadrez();
        jogo.setNome(nome);
        jogo.setPreco(preco);
        jogo.setDescricao("Conjunto de teste");
        jogo.setEstoqueDisponivel(estoque);
        em.persist(jogo);
        return jogo.getId();
    }

    @Transactional
    public String criarCupom(TipoCupomDesconto tipo, String valor, boolean ativo, LocalDate validade,
            Integer usoMaximo, int usosRealizados, boolean porUsuario) {
        CupomDesconto cupom = new CupomDesconto();
        cupom.setCodigo("T-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        cupom.setTipo(tipo);
        cupom.setValor(new BigDecimal(valor));
        cupom.setAtivo(ativo);
        cupom.setDataValidade(validade);
        cupom.setUsoMaximo(usoMaximo);
        cupom.setUsosRealizados(usosRealizados);
        cupom.setPorUsuario(porUsuario);
        em.persist(cupom);
        return cupom.getCodigo();
    }

    public String cupomValido(TipoCupomDesconto tipo, String valor) {
        return criarCupom(tipo, valor, true, LocalDate.now().plusDays(30), 100, 0, false);
    }

    /** Pedido já pago do usuário com o cupom: faz o porUsuario recusar um segundo uso. */
    @Transactional
    public void criarPedidoComCupom(Long usuarioId, String codigo, PedidoStatus status) {
        Pedido pedido = new Pedido();
        pedido.setUsuario(em.find(Usuario.class, usuarioId));
        pedido.setStatus(status);
        pedido.setCupom(em.createQuery("from CupomDesconto where codigo = ?1", CupomDesconto.class)
                .setParameter(1, codigo).getSingleResult());
        pedido.setSubtotal(BigDecimal.TEN);
        pedido.setDesconto(BigDecimal.ZERO);
        pedido.setFrete(BigDecimal.ZERO);
        pedido.setTaxas(BigDecimal.ZERO);
        pedido.setValorTotal(BigDecimal.TEN);
        em.persist(pedido);
    }

    @Transactional
    public Retrato estado(Long jogoId, String codigoCupom) {
        return new Retrato(
                em.createQuery("select count(p) from Pedido p", Long.class).getSingleResult(),
                em.createQuery("select count(i) from PedidoItem i", Long.class).getSingleResult(),
                em.createQuery("select count(p) from Pagamento p", Long.class).getSingleResult(),
                estoque(jogoId),
                codigoCupom == null ? 0 : usosCupom(codigoCupom));
    }

    @Transactional
    public int estoque(Long jogoId) {
        return em.createQuery("select j.estoqueDisponivel from JogoXadrez j where j.id = ?1", Integer.class)
                .setParameter(1, jogoId).getSingleResult();
    }

    @Transactional
    public int usosCupom(String codigo) {
        Integer usos = em.createQuery("select c.usosRealizados from CupomDesconto c where c.codigo = ?1", Integer.class)
                .setParameter(1, codigo).getSingleResult();
        return usos == null ? 0 : usos;
    }

    @Transactional
    public PedidoStatus statusPedido(Long pedidoId) {
        return em.find(Pedido.class, pedidoId).getStatus();
    }

    @Transactional
    public long pedidosDoUsuario(Long usuarioId) {
        return em.createQuery("select count(p) from Pedido p where p.usuario.id = ?1", Long.class)
                .setParameter(1, usuarioId).getSingleResult();
    }

    @Transactional
    public void definirDataCadastroPedido(Long pedidoId, LocalDateTime dataCadastro) {
        em.find(Pedido.class, pedidoId).setDataCadastro(dataCadastro);
        em.flush();
        em.clear();
    }

    @Transactional
    public Usuario usuario(Long id) {
        Usuario usuario = em.find(Usuario.class, id);
        em.detach(usuario);
        return usuario;
    }

    @Transactional
    public void definirCpf(Long usuarioId, String cpf) {
        em.find(Usuario.class, usuarioId).setCpf(cpf);
    }

    /** CPF com dígitos verificadores corretos e único entre os testes. */
    public static String novoCpf() {
        while (true) {
            StringBuilder base = new StringBuilder();
            for (int i = 0; i < 9; i++) {
                base.append(ThreadLocalRandom.current().nextInt(10));
            }
            String cpf = base.toString();
            cpf += dv(cpf, 9);
            cpf += dv(cpf, 10);
            if (cpf.chars().distinct().count() > 1) {
                return cpf;
            }
        }
    }

    private static int dv(String digitos, int tamanho) {
        int soma = 0;
        for (int i = 0; i < tamanho; i++) {
            soma += (digitos.charAt(i) - '0') * (tamanho + 1 - i);
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
