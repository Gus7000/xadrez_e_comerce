import { PedidoStatus } from '../../models/admin.model';

// Rótulo e cor (classe .gb-chip-*) de cada status de pedido. A cor sempre vem acompanhada do rótulo.
export const STATUS_PEDIDO: Record<PedidoStatus, { rotulo: string; chip: string; cor: string }> = {
  AGUARDANDO_PAGAMENTO: { rotulo: 'Aguardando pagamento', chip: 'gb-chip-warn', cor: '#c98a1b' },
  PAGO: { rotulo: 'Pago', chip: 'gb-chip-ok', cor: '#2e6b3a' },
  ENVIADO_PARA_ENTREGA: { rotulo: 'Enviado', chip: 'gb-chip-info', cor: '#2f5d8a' },
  ENTREGUE: { rotulo: 'Entregue', chip: 'gb-chip-neutral', cor: '#80756d' },
  CANCELADO: { rotulo: 'Cancelado', chip: 'gb-chip-danger', cor: '#ba1a1a' },
  ESTORNADO: { rotulo: 'Estornado', chip: 'gb-chip-danger', cor: '#8c3b3b' },
};

export const ORDEM_STATUS: PedidoStatus[] = [
  'AGUARDANDO_PAGAMENTO',
  'PAGO',
  'ENVIADO_PARA_ENTREGA',
  'ENTREGUE',
  'CANCELADO',
  'ESTORNADO',
];

// Status que contam como receita realizada
export const STATUS_FATURADOS: PedidoStatus[] = ['PAGO', 'ENVIADO_PARA_ENTREGA', 'ENTREGUE'];
