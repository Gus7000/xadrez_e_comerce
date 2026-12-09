// Poses da mão (modelo "Posable anatomical right hand", Innerscene, CC0).
//
// Cada valor é uma rotação Euler XYZ, em radianos, aplicada POR CIMA da rotação de
// repouso do osso. Eixos locais descobertos no modelo:
//   dedos (index/middle/ring/pinky): Z negativo = flexão (fechar); X = desvio lateral.
//   polegar: X positivo = oposição (vai para a palma); Z negativo = flexão.
// Ossos: hand_r, thumb_01..03_r, index_01..03_r, middle_01..03_r, ring_01..03_r, pinky_01..03_r.

export type RotacaoOsso = readonly [x: number, y: number, z: number];
export type PoseMao = Readonly<Record<string, RotacaoOsso>>;

/** Pinça: polegar, indicador e médio seguram a cabeça do peão; anelar e mínimo relaxados. */
export const HAND_POSE: PoseMao = {
  thumb_01_r: [0.62, 0.1, -0.12],
  thumb_02_r: [0.12, 0, -0.32],
  thumb_03_r: [0, 0, -0.38],
  index_01_r: [0.04, 0, -0.62],
  index_02_r: [0, 0, -0.88],
  index_03_r: [0, 0, -0.42],
  middle_01_r: [-0.02, 0, -0.56],
  middle_02_r: [0, 0, -0.9],
  middle_03_r: [0, 0, -0.42],
  ring_01_r: [-0.06, 0, -1.02],
  ring_02_r: [0, 0, -1.25],
  ring_03_r: [0, 0, -0.75],
  pinky_01_r: [-0.12, 0, -1.12],
  pinky_02_r: [0, 0, -1.3],
  pinky_03_r: [0, 0, -0.72],
};

/** Soltar: os dedos da pinça se abrem; anelar e mínimo acompanham de leve. */
export const HAND_RELEASE: PoseMao = {
  thumb_01_r: [0.28, 0.1, 0.12],
  thumb_02_r: [0.05, 0, -0.08],
  thumb_03_r: [0, 0, -0.1],
  index_01_r: [0.1, 0, -0.28],
  index_02_r: [0, 0, -0.35],
  index_03_r: [0, 0, -0.15],
  middle_01_r: [0, 0, -0.24],
  middle_02_r: [0, 0, -0.38],
  middle_03_r: [0, 0, -0.16],
  ring_01_r: [-0.08, 0, -0.7],
  ring_02_r: [0, 0, -0.9],
  ring_03_r: [0, 0, -0.5],
  pinky_01_r: [-0.16, 0, -0.8],
  pinky_02_r: [0, 0, -0.95],
  pinky_03_r: [0, 0, -0.5],
};

/**
 * Orientação da mão em relação à câmera (radianos). A mão vem do fundo em direção à câmera:
 * pontas dos dedos voltadas para a câmera, pulso apontando para trás (−Z), para dentro do escuro.
 *   elevacao: quanto o pulso fica acima da pinça (0 = antebraço horizontal).
 *   giro: rotação em torno do eixo pulso→pinça (0 = dorso da mão para cima).
 *   guinada: desvio lateral do antebraço (0 = exatamente atrás do peão).
 */
export const HAND_ORIENTACAO = { elevacao: 0.18, giro: 0.35, guinada: 0 } as const;
