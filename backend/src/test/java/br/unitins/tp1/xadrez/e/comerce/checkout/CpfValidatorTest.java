package br.unitins.tp1.xadrez.e.comerce.checkout;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.validation.CpfValidator;

class CpfValidatorTest {

    private final CpfValidator validator = new CpfValidator();

    @Test
    void aceitaCpfValidoComOuSemPontuacao() {
        assertTrue(CpfValidator.valido("12345678909"));
        assertTrue(CpfValidator.valido("123.456.789-09"));
        assertTrue(CpfValidator.valido("529.982.247-25"));
    }

    @Test
    void recusaDigitosVerificadoresErrados() {
        assertFalse(CpfValidator.valido("12345678900"));
        assertFalse(CpfValidator.valido("529.982.247-52"));
    }

    @Test
    void recusaSequenciasRepetidas() {
        for (int d = 0; d <= 9; d++) {
            String repetido = String.valueOf(d).repeat(11);
            assertFalse(CpfValidator.valido(repetido), repetido);
            assertFalse(CpfValidator.valido(CpfValidator.formatar(repetido)), repetido);
        }
    }

    @Test
    void recusaFormatoErrado() {
        assertFalse(CpfValidator.valido("1234567890"));
        assertFalse(CpfValidator.valido("123.456.78909"));
        assertFalse(CpfValidator.valido("abc.def.ghi-jk"));
    }

    @Test
    void nuloEVazioFicamParaONotBlank() {
        assertTrue(validator.isValid(null, null));
        assertTrue(validator.isValid("  ", null));
    }

    @Test
    void normalizaEFormata() {
        assertEquals("12345678909", CpfValidator.somenteDigitos("123.456.789-09"));
        assertEquals("123.456.789-09", CpfValidator.formatar("12345678909"));
    }
}
