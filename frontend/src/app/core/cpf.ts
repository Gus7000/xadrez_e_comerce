import { AbstractControl, ValidationErrors } from '@angular/forms';

/** O GET /me devolve o CPF só com dígitos; a tela mostra 000.000.000-00 e aceita os dois jeitos. */
export function digitosCpf(valor: unknown): string {
  return String(valor ?? '').replace(/\D/g, '').slice(0, 11);
}

/** Máscara progressiva: serve para o valor vindo da API e para cada tecla digitada. */
export function formatarCpf(valor: unknown): string {
  const d = digitosCpf(valor);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** Dígitos verificadores (o backend confere de novo com @Cpf). */
export function cpfValido(valor: unknown): boolean {
  const d = digitosCpf(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

export function validadorCpf(controle: AbstractControl): ValidationErrors | null {
  const valor = controle.value;
  if (valor === null || valor === undefined || valor === '') return null; // "required" cuida do vazio
  return cpfValido(valor) ? null : { cpf: true };
}
