package br.unitins.tp1.xadrez.e.comerce.avaliacao;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.mapper.AvaliacaoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;

/** Nome público do autor: "Ana S.", nunca dado pessoal. */
class AvaliacaoMapperTest {

    private static String autor(String nome) {
        Usuario u = new Usuario();
        u.setNome(nome);
        u.setEmail("ana@exemplo.com");
        return AvaliacaoMapper.autor(u);
    }

    @Test
    void primeiroNomeEInicialDoUltimoSobrenome() {
        assertEquals("Ana S.", autor("Ana Souza"));
        assertEquals("Ana S.", autor("  ana   maria  souza "));
        assertEquals("Ana", autor("Ana"));
    }

    @Test
    void semNomeOuNomeComEmailViraCliente() {
        assertEquals("Cliente", autor(null));
        assertEquals("Cliente", autor("   "));
        assertEquals("Cliente", autor("ana@exemplo.com"));
        assertEquals("Cliente", AvaliacaoMapper.autor(null));
    }
}
