package br.unitins.tp1.xadrez.e.comerce.validation;

import java.util.regex.Pattern;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

/** Regra do CPF num lugar só: a anotação {@link Cpf} e o service usam estes métodos. */
public class CpfValidator implements ConstraintValidator<Cpf, String> {

    private static final Pattern FORMATO = Pattern.compile("^(\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}|\\d{11})$");

    @Override
    public boolean isValid(String valor, ConstraintValidatorContext context) {
        // Vazio fica com o @NotBlank, para não repetir duas mensagens no mesmo campo.
        return valor == null || valor.isBlank() || valido(valor);
    }

    public static boolean valido(String valor) {
        if (valor == null || !FORMATO.matcher(valor.trim()).matches()) {
            return false;
        }
        String digitos = somenteDigitos(valor);
        if (digitos.chars().distinct().count() == 1) {
            return false;
        }
        return digitoVerificador(digitos, 9) == digitos.charAt(9) - '0'
                && digitoVerificador(digitos, 10) == digitos.charAt(10) - '0';
    }

    /** "123.456.789-09" → "12345678909". */
    public static String somenteDigitos(String valor) {
        return valor == null ? null : valor.replaceAll("\\D", "");
    }

    /** "12345678909" → "123.456.789-09". */
    public static String formatar(String digitos) {
        if (digitos == null || digitos.length() != 11) {
            return digitos;
        }
        return digitos.substring(0, 3) + "." + digitos.substring(3, 6) + "." + digitos.substring(6, 9) + "-"
                + digitos.substring(9);
    }

    // Módulo 11: pesos decrescentes a partir de (tamanho + 1).
    private static int digitoVerificador(String digitos, int tamanho) {
        int soma = 0;
        for (int i = 0; i < tamanho; i++) {
            soma += (digitos.charAt(i) - '0') * (tamanho + 1 - i);
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
