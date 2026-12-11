export interface GaleriaCliente {
  id: number;
  url: string;
  principal: boolean;
  ordem: number;
  tamanho: number;
  origem: 'jogo-xadrez' | 'tabuleiro' | 'kit-peca' | 'relogio';
}

export interface MaterialCliente {
  id: number;
  nome: string;
}

export interface FabricanteCliente {
  id: number;
  nome: string;
}

export interface TabuleiroCliente {
  id: number;
  tamanho: string;
  material: MaterialCliente;
  fabricante: FabricanteCliente;
  imagens: unknown[] | null;
}

export interface ItemKitCliente {
  id: number;
  peca: { id: number; tipo: string; cor: string; material?: MaterialCliente | null; diametroCm?: number | null; alturaCm?: number | null };
  quantidade: number;
}

export interface KitCliente {
  id: number;
  itens: ItemKitCliente[];
  fabricante: FabricanteCliente;
  imagens: unknown[] | null;
}

export interface RelogioDigitalCliente {
  incremento: number | null;
  displayDuplo: boolean | null;
  temBuzzer: boolean | null;
  modoTempo: string[] | null;
}
export interface RelogioAnalogicoCliente {
  temBandeira: boolean | null;
  necessitaPilha: boolean | null;
  mecanismo: { id: number; nome: string } | null;
}
export interface RelogioCliente {
  id: number;
  modelo: string;
  dimensoes: string;
  fabricante: FabricanteCliente;
  relogioDigital: RelogioDigitalCliente | null;
  relogioAnalogico: RelogioAnalogicoCliente | null;
  imagens: unknown[] | null;
}

export interface JogoCliente {
  id: number;
  nome: string;
  preco: number;
  descricao: string;
  kitPeca: KitCliente;
  tabuleiro: TabuleiroCliente;
  relogio: RelogioCliente | null;
  imagemPrincipalUrl: string | null;
  galeria: GaleriaCliente[];
  /** >= 0. Já descontados os pedidos em aberto. Pode faltar em respostas antigas. */
  estoqueDisponivel?: number | null;
  /** Média das avaliações (1 casa decimal) ou null sem avaliações. Pode faltar em respostas antigas. */
  mediaAvaliacoes?: number | null;
  /** Quantidade de avaliações (0 sem avaliações). */
  totalAvaliacoes?: number;
}

