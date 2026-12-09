package br.unitins.tp1.xadrez.e.comerce.validation;

import static java.lang.annotation.ElementType.ANNOTATION_TYPE;
import static java.lang.annotation.ElementType.FIELD;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.ElementType.PARAMETER;
import static java.lang.annotation.ElementType.TYPE_USE;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Documented;
import java.lang.annotation.Retention;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

/**
 * CPF válido: 11 dígitos (com ou sem pontuação "000.000.000-00"), dígitos verificadores
 * corretos e sem sequência repetida (111.111.111-11 etc.). Nulo ou vazio é aceito: combine com
 * {@code @NotBlank} quando o campo for obrigatório.
 */
@Documented
@Constraint(validatedBy = CpfValidator.class)
@Target({ METHOD, FIELD, ANNOTATION_TYPE, PARAMETER, TYPE_USE })
@Retention(RUNTIME)
public @interface Cpf {

    String message() default "CPF inválido. Confira os 11 dígitos.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
