/**
 * Telefone brasileiro com DDD: (00) 0000-0000 ou (00) 00000-0000. A API guarda o texto que
 * recebe e aceita com ou sem máscara (UsuarioPerfilUpdateDTO); a loja sempre exibe e envia
 * mascarado, para o mesmo número aparecer igual em todas as telas.
 */
export function digitosTelefone(valor: unknown): string {
  return String(valor ?? '').replace(/\D/g, '').slice(0, 11);
}

/** Máscara progressiva: serve para o valor vindo da API e para cada tecla digitada. */
export function formatarTelefone(valor: unknown): string {
  const d = digitosTelefone(valor);
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = `(${d.slice(0, 2)}) `;
  const resto = d.slice(2);
  if (resto.length <= 4) return ddd + resto;
  const corte = resto.length === 9 ? 5 : 4; // celular com 9 dígitos
  return `${ddd}${resto.slice(0, corte)}-${resto.slice(corte)}`;
}
