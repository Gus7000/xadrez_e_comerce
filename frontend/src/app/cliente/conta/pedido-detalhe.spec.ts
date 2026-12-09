import { etapasDoPedido, mensagemDoStatus } from './pedido-detalhe';

describe('detalhe do pedido: status', () => {
  it('mensagem por status, com recusado orientando o cliente', () => {
    expect(mensagemDoStatus({ status: 'AGUARDANDO_PAGAMENTO', pagamentoStatus: 'PENDENTE' }).titulo).toContain('Aguardando');
    const recusado = mensagemDoStatus({ status: 'AGUARDANDO_PAGAMENTO', pagamentoStatus: 'RECUSADO' });
    expect(recusado.tipo).toBe('erro');
    expect(recusado.texto).toContain('fale com a gente');
    expect(mensagemDoStatus({ status: 'PAGO', pagamentoStatus: 'AUTORIZADO' }).tipo).toBe('sucesso');
    expect(mensagemDoStatus({ status: 'ESTORNADO', pagamentoStatus: 'ESTORNADO' }).titulo).toBe('Pagamento estornado.');
  });

  it('linha do tempo marca a etapa atual e a recusa', () => {
    expect(etapasDoPedido({ status: 'PAGO', pagamentoStatus: 'AUTORIZADO' }).map((e) => e.estado)).toEqual(['feita', 'feita', 'atual', 'pendente']);
    const recusado = etapasDoPedido({ status: 'AGUARDANDO_PAGAMENTO', pagamentoStatus: 'RECUSADO' });
    expect(recusado[1]).toEqual({ rotulo: 'Pagamento recusado', estado: 'falha' });
    expect(etapasDoPedido({ status: 'CANCELADO', pagamentoStatus: null }).map((e) => e.rotulo)).toEqual(['Pedido recebido', 'Cancelado']);
  });
});
