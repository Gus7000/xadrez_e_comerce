/** Seções principais. As três "aberturas" filtram o catálogo pelo tipo de relógio. */
export const SECOES = [
  { rotulo: 'Coleção', descricao: 'todos os conjuntos', link: '/catalogo', params: null },
  { rotulo: 'Casa', descricao: 'sem relógio', link: '/catalogo', params: { relogio: 'sem' } },
  { rotulo: 'Clube', descricao: 'relógio analógico', link: '/catalogo', params: { relogio: 'analogico' } },
  { rotulo: 'Torneio', descricao: 'relógio digital', link: '/catalogo', params: { relogio: 'digital' } },
] as const;


/** Abertura ativa a partir do ?relogio do catálogo (null = coleção inteira ou outro filtro). */
export function aberturaDoRelogio(relogio: string | null | undefined) {
  return SECOES.find((s) => s.params?.relogio === relogio) ?? null;
}
