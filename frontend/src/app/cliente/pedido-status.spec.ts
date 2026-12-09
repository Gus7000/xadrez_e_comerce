import { podeCancelar, rotuloStatusPedido } from './pedido-status';

describe('status do pedido', () => {
  it('mostra o texto certo, sem "_"', () => {
    expect(rotuloStatusPedido('AGUARDANDO_PAGAMENTO')).toBe('Aguardando pagamento');
    expect(rotuloStatusPedido('ENVIADO_PARA_ENTREGA')).toBe('Enviado para entrega');
    expect(rotuloStatusPedido('STATUS_NOVO_DA_API')).toBe('Status novo da api');
  });

  it('só oferece cancelar quando a API pode aceitar', () => {
    expect(podeCancelar('AGUARDANDO_PAGAMENTO')).toBe(true);
    expect(podeCancelar('PAGO')).toBe(true);
    expect(podeCancelar('ENVIADO_PARA_ENTREGA')).toBe(false);
    expect(podeCancelar('CANCELADO')).toBe(false);
  });
});
