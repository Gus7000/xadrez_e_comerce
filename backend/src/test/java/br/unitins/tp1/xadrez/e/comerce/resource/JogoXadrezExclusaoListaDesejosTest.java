package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.ListaDesejos;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;

/** Excluir conjunto que está em lista de desejos: sai das listas (não é 409, lista não é venda). */
@QuarkusTest
@TestSecurity(user = "admin", roles = "ADMIN")
class JogoXadrezExclusaoListaDesejosTest {

    @Inject
    EntityManager em;

    @Test
    void excluirConjuntoEmListaDeDesejosRemoveDasListasNaMesmaTransacao() {
        long[] ids = QuarkusTransaction.requiringNew().call(() -> {
            JogoXadrez jogo = new JogoXadrez();
            jogo.setNome("Conjunto desejado");
            jogo.setKitPeca(em.find(KitPeca.class, 1L));
            jogo.setTabuleiro(em.find(Tabuleiro.class, 1L));
            em.persist(jogo);

            // Lista A: o conjunto excluído + outro que deve continuar. Lista B: só o excluído.
            ListaDesejos a = lista("a");
            a.getJogos().add(jogo);
            a.getJogos().add(em.find(JogoXadrez.class, 1L));
            ListaDesejos b = lista("b");
            b.getJogos().add(jogo);
            return new long[] { jogo.getId(), a.getId(), b.getId() };
        });

        given().when().delete("/admin/jogo-xadrez/" + ids[0]).then().statusCode(204);

        QuarkusTransaction.requiringNew().run(() -> {
            assertNull(em.find(JogoXadrez.class, ids[0]));
            assertEquals(Set.of(1L), idsDosJogos(em.find(ListaDesejos.class, ids[1])));
            ListaDesejos b = em.find(ListaDesejos.class, ids[2]);
            assertNotNull(b, "a lista continua existindo, só vazia");
            assertEquals(Set.of(), idsDosJogos(b));
            assertEquals(0L, ((Number) em.createNativeQuery(
                    "select count(*) from lista_desejos_jogo where jogo_id = ?1")
                    .setParameter(1, ids[0]).getSingleResult()).longValue());
        });
        given().when().get("/admin/jogo-xadrez/" + ids[0]).then().statusCode(404);
    }

    private ListaDesejos lista(String sufixo) {
        Usuario usuario = new Usuario();
        usuario.setEmail("desejo-" + sufixo + "-" + System.nanoTime() + "@mail.com");
        em.persist(usuario);
        ListaDesejos lista = new ListaDesejos();
        lista.setUsuario(usuario);
        em.persist(lista);
        return lista;
    }

    private static Set<Long> idsDosJogos(ListaDesejos lista) {
        return lista.getJogos().stream().map(JogoXadrez::getId).collect(Collectors.toSet());
    }
}
