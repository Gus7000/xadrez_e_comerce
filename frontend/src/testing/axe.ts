import axe from 'axe-core';

/** Tempo para testes que rodam o axe: a primeira execução num worker carregado passa dos 5 s padrão. */
export const TIMEOUT_AXE = 20_000;

let fila: Promise<unknown> = Promise.resolve();

/**
 * Checagem de acessibilidade (axe-core) para os testes de componente. Só é importado por *.spec.ts:
 * não entra no bundle. "color-contrast" fica de fora porque o jsdom não calcula cores
 * (o contraste dos tokens está calculado no DESIGN.md, seção 2.2); "region" porque o
 * componente é testado fora da casca da página (header/main/footer).
 * As execuções entram numa fila: o axe não aceita duas ao mesmo tempo.
 */
export function violacoesAxe(elemento: Element): Promise<string[]> {
  const execucao = fila.then(() => axe.run(elemento, {
    resultTypes: ['violations'],
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  }));
  fila = execucao.catch(() => undefined);
  return execucao.then((r) => r.violations.map((v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`));
}

/** Modos do painel de acessibilidade (data-contraste no <html>); '' = padrão. */
export const MODOS_CONTRASTE = ['', 'alto-claro', 'alto-escuro'] as const;

/**
 * Roda o axe com o <html> em cada modo de contraste. O jsdom não resolve as cores (por isso
 * "color-contrast" segue desligado e os 7:1 das paletas estão calculados no relatório), mas o
 * teste garante que nenhum modo muda estrutura, nomes ou papéis de forma a criar violações.
 */
export async function violacoesAxeEmCadaContraste(elemento: Element): Promise<string[]> {
  const html = elemento.ownerDocument.documentElement;
  const todas: string[] = [];
  try {
    for (const modo of MODOS_CONTRASTE) {
      if (modo) html.setAttribute('data-contraste', modo);
      else html.removeAttribute('data-contraste');
      todas.push(...(await violacoesAxe(elemento)).map((v) => `[${modo || 'padrão'}] ${v}`));
    }
  } finally {
    html.removeAttribute('data-contraste');
  }
  return todas;
}
