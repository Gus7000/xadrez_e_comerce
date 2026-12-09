/**
 * Texto de disponibilidade a partir do estoqueDisponivel da API (o front só exibe; quem decide
 * se dá para comprar é a prévia e o POST /me/pedidos). Sem o campo, não mostra nada.
 */
export const LIMITE_ULTIMAS = 3;

export function avisoEstoque(estoque: number | null | undefined): { esgotado: boolean; texto: string } | null {
  if (estoque === null || estoque === undefined) return null;
  if (estoque <= 0) return { esgotado: true, texto: 'Esgotado' };
  if (estoque === 1) return { esgotado: false, texto: 'Última unidade' };
  if (estoque <= LIMITE_ULTIMAS) return { esgotado: false, texto: `Últimas ${estoque} unidades` };
  return null;
}

export function esgotado(estoque: number | null | undefined): boolean {
  return estoque !== null && estoque !== undefined && estoque <= 0;
}
