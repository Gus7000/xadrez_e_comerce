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

export interface RelogioCliente {
  id: number;
  modelo: string;
  dimensoes: string;
  fabricante: FabricanteCliente;
  relogioDigital: unknown | null;
  relogioAnalogico: unknown | null;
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
}

