/**
 * Fotos editoriais (ambientes) servidas de public/editorial/, em WebP, cada uma em 2 larguras.
 * Licenças e links de origem: docs/CREDITOS-IMAGENS.md. O crédito curto aparece junto da foto
 * (exigência das licenças CC BY). Fotos de produto NÃO entram aqui: vêm do backend.
 */
export interface FotoEditorial {
  readonly arquivo: string;
  /** Larguras geradas (px), da menor para a maior. */
  readonly larguras: readonly [number, number];
  readonly alt: string;
  readonly credito: string;
}

export interface Ambiente extends FotoEditorial {
  readonly legenda: string;
}

export function srcDe(f: FotoEditorial): string {
  return `/editorial/${f.arquivo}-${f.larguras[0]}.webp`;
}

export function srcsetDe(f: FotoEditorial): string {
  return f.larguras.map((w) => `/editorial/${f.arquivo}-${w}.webp ${w}w`).join(', ');
}

/** Foto larga logo depois da intro. */
export const FOTO_ABERTURA: FotoEditorial = {
  arquivo: 'abertura', larguras: [900, 1600],
  alt: 'Duas mãos movem peças de madeira sobre um tabuleiro, em uma partida em casa.',
  credito: 'Foto: Shixart1985 · CC BY 2.0',
};

/** Fundo dos painéis "Três aberturas", na mesma ordem de SECOES (Casa, Clube, Torneio). */
export const FOTOS_ABERTURAS: Readonly<Record<string, FotoEditorial>> = {
  Casa: {
    arquivo: 'casa', larguras: [540, 900], alt: '',
    credito: 'Shixart1985 · CC BY 2.0',
  },
  Clube: {
    arquivo: 'clube', larguras: [540, 900], alt: '',
    credito: 'Biser Todorov · CC BY 4.0',
  },
  Torneio: {
    arquivo: 'torneio', larguras: [540, 900], alt: '',
    credito: 'dsb nola · CC BY 2.0',
  },
};

/** Faixa "Onde se joga". */
export const AMBIENTES: readonly Ambiente[] = [
  {
    arquivo: 'rua', larguras: [540, 900], legenda: 'Na calçada, no Brasil',
    alt: 'Dois homens curvados sobre um tabuleiro improvisado em um caixote, numa calçada movimentada.',
    credito: 'Wilfredo Rodríguez · CC0',
  },
  {
    arquivo: 'parque', larguras: [540, 900], legenda: 'No parque, em Isfahan',
    alt: 'Dois senhores jogam em uma mesa de pedra entre as árvores de um parque.',
    credito: 'Ivan Mlinaric · CC BY 2.0',
  },
  {
    arquivo: 'banco', larguras: [540, 900], legenda: 'No banco, Nova York, 1946',
    alt: 'Foto em preto e branco: dois senhores de chapéu jogam sobre um banco do Central Park.',
    credito: 'NARA · domínio público',
  },
  {
    arquivo: 'cafe', larguras: [540, 900], legenda: 'No café, pela manhã',
    alt: 'Foto em preto e branco de um tabuleiro posto ao lado de uma xícara, junto à janela.',
    credito: 'Rhum Hun · CC BY 3.0',
  },
  {
    arquivo: 'praca', larguras: [540, 900], legenda: 'Na praça, em Hong Kong',
    alt: 'Mesas de pedra com tabuleiro gravado em uma praça arborizada.',
    credito: 'Wing1990hk · CC BY 3.0',
  },
];
