import { PedidoStatus } from '../models/admin.model';

/**
 * Rótulo e ícone de cada status de pedido na área do cliente. O status vem da API;
 * aqui só se traduz para texto (antes, replace('_', ' ') trocava só o primeiro "_").
 */
export const STATUS_PEDIDO_CLIENTE: Record<PedidoStatus, { rotulo: string; icone: string }> = {
  AGUARDANDO_PAGAMENTO: { rotulo: 'Aguardando pagamento', icone: 'schedule' },
  PAGO: { rotulo: 'Pagamento aprovado', icone: 'check_circle_outline' },
  ENVIADO_PARA_ENTREGA: { rotulo: 'Enviado para entrega', icone: 'local_shipping' },
  ENTREGUE: { rotulo: 'Entregue', icone: 'inventory_2' },
  CANCELADO: { rotulo: 'Cancelado', icone: 'block' },
  ESTORNADO: { rotulo: 'Estornado', icone: 'undo' },
};

/** Rótulo seguro: um status novo da API aparece por extenso, nunca com "_". */
export function rotuloStatusPedido(status: string): string {
  return STATUS_PEDIDO_CLIENTE[status as PedidoStatus]?.rotulo ?? status.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

/**
 * Quando o cliente pode pedir o cancelamento. Espelha o PedidoServiceImpl.cancel: aguardando
 * pagamento cancela; pago tenta o estorno (a API recusa se o pagamento não foi autorizado e
 * a tela mostra a mensagem dela).
 */
export function podeCancelar(status: PedidoStatus): boolean {
  return status === 'AGUARDANDO_PAGAMENTO' || status === 'PAGO';
}
