/** Contrato do checkout (frontend/docs/CONTRATO-CHECKOUT.md). Valores sempre da API. */
export interface ItemPedidoRequest {
  jogoId: number;
  quantidade: number;
}

/** MePedidoRequestDTO: o mesmo corpo na prévia e no pedido. */
export interface PedidoRequest {
  items: ItemPedidoRequest[];
  enderecoId: number | null;
  cupomCodigo: string | null;
}

export type TipoCupom = 'FIXO' | 'PERCENTUAL' | 'FRETEGRATIS';

export interface CupomValidacao {
  codigo: string;
  tipo: TipoCupom;
  valor: number;
  desconto: number;
  freteGratis: boolean;
  dataValidade: string | null;
}

export interface PreviaItem {
  jogoId: number;
  jogoNome: string;
  imagemUrl: string | null;
  quantidade: number;
  precoUnitario: number;
  totalItem: number;
  estoqueDisponivel: number;
}

export interface Previa {
  items: PreviaItem[];
  subtotal: number;
  desconto: number;
  frete: number;
  taxas: number;
  valorTotal: number;
  cupom: CupomValidacao | null;
  cadastroCompleto: boolean;
  pendencias: string[];
}

// ---------- Pagamento (PagamentoDTO polimórfico, discriminado por "tipo") ----------
export type TipoPagamento = 'PIX' | 'BOLETO' | 'CARTAO_CREDITO' | 'CARTAO_DEBITO';

export type PagamentoRequest =
  | { tipo: 'PIX' }
  | { tipo: 'BOLETO' }
  | { tipo: 'CARTAO_CREDITO'; bandeira: string; parcelas: number; nomeTitular: string; numeroCartao: string; cvv: string }
  | { tipo: 'CARTAO_DEBITO'; banco: string; nomeTitular: string; numeroCartao: string; cvv: string };

export interface PagamentoResponse {
  id: number;
  pedidoId: number;
  tipo: TipoPagamento;
  status: 'PENDENTE' | 'AUTORIZADO' | 'RECUSADO' | 'ESTORNADO';
  identificadorTransacao: string | null;
  valor: number;
  dataConfirmacao: string | null;
  chavePix: string | null;
  bandeira: string | null;
  parcelas: number | null;
  nomeTitular: string | null;
  ultimosDigitos: string | null;
  banco: string | null;
  linhaDigitavel: string | null;
  dataVencimento: string | null;
  dataCadastro: string | null;
  /** SIMULADO ou MERCADOPAGO (Pix real). */
  gateway?: 'SIMULADO' | 'MERCADOPAGO';
  /** Valor efetivamente cobrado (menor que o total no ambiente de demonstração). */
  valorCobrado?: number | null;
  /** Código "Pix copia e cola" (Pix real). */
  pixCopiaCola?: string | null;
  /** QR Code em base64, sem o prefixo data:. */
  pixQrBase64?: string | null;
  /** ISO 8601 com fuso. */
  pixExpiraEm?: string | null;
  /** Pix pendente com prazo vencido (calculado no servidor). */
  pixExpirado?: boolean;
}
