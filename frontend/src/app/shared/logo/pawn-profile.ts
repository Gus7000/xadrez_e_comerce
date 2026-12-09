// Perfil Staunton do peão: meia-silhueta (x = raio, y = altura), normalizada para altura 1.
// A mesma lista gera o peão 3D (LatheGeometry na intro) e o SVG da logomarca, para que
// os dois tenham exatamente a mesma silhueta.
//
// Os pontos são objetos { x, y } simples (compatíveis com THREE.Vector2) para que a logo
// não precise importar o three.js: a intro converte com `new Vector2(p.x, p.y)`.

export interface PontoPerfil {
  readonly x: number;
  readonly y: number;
}

// Cabeça esférica: centro e raio (antes da normalização).
const CABECA_CY = 0.835;
const CABECA_R = 0.172;

function cabeca(): PontoPerfil[] {
  const pontos: PontoPerfil[] = [];
  // Começa onde a esfera encontra o pescoço (x ≈ 0.1) e sobe até o topo (x = 0).
  const inicio = Math.asin(0.098 / CABECA_R);
  const passos = 14;
  for (let i = 0; i <= passos; i++) {
    const t = inicio + ((Math.PI - inicio) * i) / passos;
    pontos.push({ x: CABECA_R * Math.sin(t), y: CABECA_CY - CABECA_R * Math.cos(t) });
  }
  return pontos;
}

const BRUTO: PontoPerfil[] = [
  { x: 0, y: 0 },
  // Sapata (plinto) com chanfro.
  { x: 0.38, y: 0 },
  { x: 0.396, y: 0.012 },
  { x: 0.4, y: 0.034 },
  { x: 0.392, y: 0.056 },
  { x: 0.362, y: 0.07 },
  // Primeiro anel (toro).
  { x: 0.346, y: 0.082 },
  { x: 0.356, y: 0.098 },
  { x: 0.352, y: 0.118 },
  { x: 0.326, y: 0.134 },
  // Segundo anel, menor.
  { x: 0.302, y: 0.142 },
  { x: 0.306, y: 0.158 },
  { x: 0.296, y: 0.177 },
  { x: 0.266, y: 0.192 },
  // Corpo em cone, levemente côncavo.
  { x: 0.236, y: 0.204 },
  { x: 0.2, y: 0.258 },
  { x: 0.166, y: 0.338 },
  { x: 0.137, y: 0.428 },
  { x: 0.118, y: 0.518 },
  { x: 0.108, y: 0.578 },
  // Colarinho: disco arredondado.
  { x: 0.13, y: 0.584 },
  { x: 0.19, y: 0.592 },
  { x: 0.218, y: 0.603 },
  { x: 0.228, y: 0.618 },
  { x: 0.222, y: 0.633 },
  { x: 0.196, y: 0.643 },
  { x: 0.136, y: 0.652 },
  { x: 0.104, y: 0.664 },
  ...cabeca(),
];

const ALTURA = BRUTO[BRUTO.length - 1].y;

/** Perfil normalizado (altura 1, base em y = 0, eixo em x = 0). */
export const PAWN_PROFILE: readonly PontoPerfil[] = BRUTO.map((p) => ({
  x: +(p.x / ALTURA).toFixed(4),
  y: +(p.y / ALTURA).toFixed(4),
}));

/** Maior raio do perfil (meia-largura da base), em unidades de altura. */
export const PAWN_MEIA_LARGURA = Math.max(...PAWN_PROFILE.map((p) => p.x));

/** Centro e raio da cabeça já normalizados (usados para posicionar a pinça da mão). */
export const PAWN_CABECA = { cy: CABECA_CY / ALTURA, r: CABECA_R / ALTURA } as const;

/**
 * Path SVG da silhueta (perfil espelhado), num viewBox de largura 2·PAWN_MEIA_LARGURA·escala
 * e altura `escala`, com a base em y = escala e o eixo em x = PAWN_MEIA_LARGURA·escala.
 */
export function pawnSvgPath(escala = 100): string {
  const cx = PAWN_MEIA_LARGURA * escala;
  const f = (v: number) => +v.toFixed(2);
  const direita = PAWN_PROFILE.map((p) => `${f(cx + p.x * escala)} ${f(escala - p.y * escala)}`);
  const esquerda = [...PAWN_PROFILE]
    .reverse()
    .slice(1, -1)
    .map((p) => `${f(cx - p.x * escala)} ${f(escala - p.y * escala)}`);
  return `M${[...direita, ...esquerda].join('L')}Z`;
}
