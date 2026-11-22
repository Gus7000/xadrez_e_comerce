// Contratos da API admin, espelhando os records em src/main/java/.../DTO.
import { Fabricante } from './fabricante.model';
import { Material } from './material.model';
import { Peca } from './peca';

// Enums com @JsonFormat(shape = OBJECT) chegam como { id, nome }
export interface EnumItem {
  id: number;
  nome: string;
}

export interface Imagem {
  id: number;
  url: string;
  principal: boolean;
  ordem: number;
  tamanho: number;
}

export interface GaleriaImagem extends Imagem {
  origem: 'jogo-xadrez' | 'tabuleiro' | 'kit-peca' | 'relogio';
}

// ---------- Componentes ----------
export interface ItemKit {
  id: number;
  peca: Peca;
  quantidade: number;
}
export interface KitPeca {
  id: number;
  itens: ItemKit[];
  custoProducao: number;
  fabricante: Fabricante;
  dataCadastro?: string;
  imagens?: Imagem[];
}
export interface KitPecaRequest {
  itens: { pecaId: number; quantidade: number }[];
  fabricanteId: number;
  custoProducao: number;
}

export interface Tabuleiro {
  id: number;
  tamanho: string;
  custoProducao: number;
  material: Material;
  fabricante: Fabricante;
  dataCadastro?: string;
  imagens?: Imagem[];
}
export interface TabuleiroRequest {
  tamanho: string;
  materialId: number;
  fabricanteId: number;
  custoProducao: number;
}

export interface Relogio {
  id: number;
  modelo: string;
  dimensoes: string;
  custoProducao: number;
  fabricante: Fabricante;
  relogioDigital: { incremento: number; displayDuplo: boolean; temBuzzer: boolean; modoTempo: string[] } | null;
  relogioAnalogico: { temBandeira: boolean; necessitaPilha: boolean; mecanismo: EnumItem } | null;
  dataCadastro?: string;
  imagens?: Imagem[];
}
// Polimórfico no backend: o campo "tipo" escolhe DIGITAL ou ANALOGICO
export type RelogioRequest =
  | {
      tipo: 'DIGITAL';
      modelo: string;
      dimensoes: string;
      fabricanteId: number;
      custoProducao: number;
      incremento: number;
      displayDuplo: boolean;
      temBuzzer: boolean;
      modoTempo: string[];
    }
  | {
      tipo: 'ANALOGICO';
      modelo: string;
      dimensoes: string;
      fabricanteId: number;
      custoProducao: number;
      temBandeira: boolean;
      necessitaPilha: boolean;
      mecanismo: number;
    };

// ---------- Conjunto (produto vendável) ----------
export interface JogoXadrez {
  id: number;
  nome: string;
  preco: number;
  custoProducao: number;
  descricao: string;
  estoqueDisponivel: number;
  kitPeca: KitPeca;
  tabuleiro: Tabuleiro;
  relogio: Relogio | null;
  dataCadastro?: string;
  imagemPrincipalUrl?: string | null;
  galeria?: GaleriaImagem[];
}
export interface JogoXadrezRequest {
  nome: string;
  preco: number;
  descricao: string;
  estoqueDisponivel: number;
  kitPecaId: number;
  tabuleiroId: number;
  relogioId: number | null;
}

// ---------- Material (admin) ----------
export interface MaterialAdmin {
  id: number;
  nome: string;
  dataCadastro?: string;
}

// ---------- Cupom ----------
export type TipoCupom = 'FIXO' | 'PERCENTUAL' | 'FRETEGRATIS';
export interface Cupom {
  id: number;
  codigo: string;
  tipo: TipoCupom;
  dataValidade: string | null;
  ativo: boolean;
  usoMaximo: number | null;
  usosRealizados: number;
  porUsuario: boolean;
  valor: number | null;
  dataCadastro?: string;
}
export interface CupomRequest {
  codigo: string;
  tipo: TipoCupom;
  dataValidade: string | null;
  ativo: boolean;
  usoMaximo: number | null;
  porUsuario: boolean;
  valor: number | null;
}

// ---------- Pedido / Pagamento ----------
export type PedidoStatus =
  | 'AGUARDANDO_PAGAMENTO'
  | 'PAGO'
  | 'ENVIADO_PARA_ENTREGA'
  | 'ENTREGUE'
  | 'CANCELADO'
  | 'ESTORNADO';

export type PagamentoStatus = 'PENDENTE' | 'AUTORIZADO' | 'RECUSADO' | 'ESTORNADO';

export interface PedidoItem {
  id: number;
  jogoId: number;
  jogoNome: string;
  imagemUrl: string | null;
  quantidade: number;
  precoUnitario: number;
  totalItem: number;
}
export interface Pedido {
  id: number;
  usuarioId: number;
  usuarioEmail: string;
  status: PedidoStatus;
  pagamentoStatus: PagamentoStatus | null;
  cupomId: number | null;
  subtotal: number;
  desconto: number;
  frete: number;
  taxas: number;
  valorTotal: number;
  endereco: { rua: string; numero: string; complemento: string; cep: string; cidade: string; estado: string } | null;
  items: PedidoItem[];
  dataCadastro: string;
}

// ---------- Usuário ----------
export interface Usuario {
  id: number | null;
  email: string;
  nome: string;
  keycloakId: string;
  dataCadastro: string | null;
  fotoUrl?: string | null;
}
