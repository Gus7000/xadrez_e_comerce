import { FormControl } from '@angular/forms';
import { cpfValido, digitosCpf, formatarCpf, validadorCpf } from './cpf';

describe('CPF', () => {
  it('máscara 000.000.000-00, com ou sem pontuação na entrada', () => {
    expect(formatarCpf('52998224725')).toBe('529.982.247-25');
    expect(formatarCpf('529.982.247-25')).toBe('529.982.247-25');
    expect(formatarCpf('529 982 247 25')).toBe('529.982.247-25');
    expect(formatarCpf('5299')).toBe('529.9');
    expect(formatarCpf('5299822')).toBe('529.982.2');
    expect(formatarCpf('529982247251234')).toBe('529.982.247-25'); // corta no 11º dígito
    expect(formatarCpf('')).toBe('');
  });

  it('envia só os dígitos', () => {
    expect(digitosCpf('529.982.247-25')).toBe('52998224725');
  });

  it('valida os dígitos verificadores e recusa sequências repetidas', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('52998224724')).toBe(false);
    expect(cpfValido('000.000.000-00')).toBe(false);
    expect(cpfValido('111.111.111-11')).toBe(false);
    expect(cpfValido('5299822472')).toBe(false);
  });

  it('validador do form: vazio fica para o required', () => {
    expect(validadorCpf(new FormControl(''))).toBeNull();
    expect(validadorCpf(new FormControl('529.982.247-25'))).toBeNull();
    expect(validadorCpf(new FormControl('000.000.000-00'))).toEqual({ cpf: true });
  });
});
