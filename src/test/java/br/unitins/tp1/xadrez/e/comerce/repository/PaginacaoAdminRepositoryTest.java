package br.unitins.tp1.xadrez.e.comerce.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Fabricante;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Material;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.test.TestTransaction;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;

// Executa as consultas reais (H2) das listagens paginadas do admin: fetch, filtro "q" e count
@QuarkusTest
@TestTransaction
class PaginacaoAdminRepositoryTest {

    @Inject FabricanteRepository fabricanteRepository;
    @Inject MaterialRepository materialRepository;
    @Inject TabuleiroRepository tabuleiroRepository;
    @Inject RelogioRepository relogioRepository;
    @Inject KitPecaRepository kitPecaRepository;
    @Inject JogoXadrezRepository jogoXadrezRepository;
    @Inject CupomDescontoRepository cupomRepository;
    @Inject PedidoRepository pedidoRepository;
    @Inject UsuarioRepository usuarioRepository;

    // sufixo único: o banco H2 é compartilhado com outros testes
    private String tag;
    private Fabricante fabricante;
    private Material material;

    // chamado no início de cada teste: o @BeforeEach rodaria fora da transação do @TestTransaction
    private void prepararBase() {
        tag = UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        fabricante = new Fabricante();
        fabricante.setNome("Fab " + tag);
        fabricanteRepository.persist(fabricante);

        material = new Material();
        material.setNome("Mat " + tag);
        materialRepository.persist(material);
    }

    @Test
    void fabricanteEMaterialDevemPaginarEFiltrar() {
        prepararBase();
        Fabricante outro = new Fabricante();
        outro.setNome("Fab " + tag + " B");
        fabricanteRepository.persist(outro);

        assertEquals(2, fabricanteRepository.contar(tag.toLowerCase()));
        assertEquals(1, fabricanteRepository.buscar(tag).page(0, 1).list().size());
        assertEquals(fabricanteRepository.count(), fabricanteRepository.contar(null));

        assertEquals(1, materialRepository.contar("mat " + tag));
        assertEquals(material.getId(), materialRepository.buscar(tag).list().get(0).getId());
        assertEquals(materialRepository.count(), materialRepository.contar(" "));
    }

    @Test
    void tabuleiroDeveFiltrarPorTamanhoMaterialOuFabricante() {
        prepararBase();
        Tabuleiro t1 = tabuleiro("40x40 " + tag, material, null);
        Tabuleiro t2 = tabuleiro("50x50", null, fabricante);
        tabuleiro("60x60", null, null);

        // pelo tamanho, pelo material e pelo fabricante (left join: nulos não somem)
        assertEquals(2, tabuleiroRepository.contar(tag));
        List<Long> ids = tabuleiroRepository.buscar(tag).list().stream().map(Tabuleiro::getId).toList();
        assertEquals(List.of(t1.getId(), t2.getId()), ids);
        assertEquals(1, tabuleiroRepository.buscar(tag).page(1, 1).list().size());
        assertEquals(tabuleiroRepository.count(), tabuleiroRepository.contar(null));
    }

    @Test
    void relogioDeveFiltrarPorModeloOuFabricante() {
        // usa os relógios do import.sql: no H2 o setval do script não roda e um persist novo colide no id
        String q = "r";
        List<Relogio> encontrados = relogioRepository.buscar(q).list();

        assertTrue(encontrados.size() > 0);
        assertEquals(encontrados.size(), relogioRepository.contar(q));
        for (Relogio r : encontrados) {
            String fab = r.getFabricante() != null ? r.getFabricante().getNome() : "";
            assertTrue((r.getModelo() + " " + fab).toUpperCase().contains("R"));
        }
        assertEquals(1, relogioRepository.buscar(q).page(0, 1).list().size());
        assertEquals(relogioRepository.count(), relogioRepository.contar(null));
    }

    @Test
    void kitEJogoDevemPaginarComFetch() {
        prepararBase();
        KitPeca kit = new KitPeca();
        kit.setFabricante(fabricante);
        kit.setItens(new ArrayList<>());
        kitPecaRepository.persist(kit);
        Tabuleiro tabuleiro = tabuleiro("45x45", material, null);

        for (int i = 1; i <= 3; i++) {
            JogoXadrez jogo = new JogoXadrez();
            jogo.setNome("Conjunto " + tag + " " + i);
            jogo.setPreco(100);
            jogo.setKitPeca(kit);
            jogo.setTabuleiro(tabuleiro);
            jogoXadrezRepository.persist(jogo);
        }

        assertEquals(1, kitPecaRepository.contar(tag));
        assertEquals(kit.getId(), kitPecaRepository.buscar(tag).list().get(0).getId());
        assertEquals(kitPecaRepository.count(), kitPecaRepository.contar(null));

        assertEquals(3, jogoXadrezRepository.contar(tag));
        List<JogoXadrez> pagina = jogoXadrezRepository.buscar(tag).page(1, 2).list();
        assertEquals(1, pagina.size());
        assertEquals("Conjunto " + tag + " 3", pagina.get(0).getNome());
        assertEquals(jogoXadrezRepository.count(), jogoXadrezRepository.contar(null));

        // busca também nos componentes: material do tabuleiro e fabricante do kit
        assertEquals(3, jogoXadrezRepository.contar("mat " + tag));
        assertEquals(3, jogoXadrezRepository.buscar("fab " + tag).list().size());
    }

    @Test
    void cupomDeveFiltrarPeloCodigo() {
        prepararBase();
        cupom("PROMO" + tag);
        cupom("FRETE" + tag);

        assertEquals(2, cupomRepository.contar(tag.toLowerCase()));
        assertEquals(1, cupomRepository.contar("promo" + tag));
        assertEquals(1, cupomRepository.buscar(tag).page(0, 1).list().size());
    }

    @Test
    void pedidosDevemVirDoMaisRecenteParaOMaisAntigo() {
        prepararBase();
        Usuario usuario = new Usuario();
        usuario.setEmail("paginacao." + tag + "@test.com");
        usuario.setNome("Paginação");
        usuarioRepository.persist(usuario);
        Pedido antigo = pedido(usuario);
        Pedido recente = pedido(usuario);

        List<Pedido> primeiraPagina = pedidoRepository.findPageAllWithItems(0, 2);
        assertEquals(List.of(recente.getId(), antigo.getId()), primeiraPagina.stream().map(Pedido::getId).toList());

        List<Long> todos = pedidoRepository.findPageAllWithItems(0, 1000).stream().map(Pedido::getId).toList();
        assertTrue(todos.size() >= 2);
        for (int i = 1; i < todos.size(); i++) {
            assertTrue(todos.get(i - 1) > todos.get(i));
        }
    }

    private Tabuleiro tabuleiro(String tamanho, Material m, Fabricante f) {
        Tabuleiro t = new Tabuleiro();
        t.setTamanho(tamanho);
        t.setMaterial(m);
        t.setFabricante(f);
        tabuleiroRepository.persist(t);
        return t;
    }


    private void cupom(String codigo) {
        CupomDesconto c = new CupomDesconto();
        c.setCodigo(codigo);
        c.setTipo(TipoCupomDesconto.FIXO);
        c.setValor(BigDecimal.TEN);
        cupomRepository.persist(c);
    }

    private Pedido pedido(Usuario usuario) {
        Pedido p = new Pedido();
        p.setUsuario(usuario);
        p.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        p.setSubtotal(BigDecimal.TEN);
        p.setDesconto(BigDecimal.ZERO);
        p.setFrete(BigDecimal.ZERO);
        p.setTaxas(BigDecimal.ZERO);
        p.setValorTotal(BigDecimal.TEN);
        pedidoRepository.persist(p);
        return p;
    }
}
