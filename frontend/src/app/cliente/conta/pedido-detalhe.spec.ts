import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { PagamentoResponse } from '../../models/checkout.model';
import { CarrinhoService } from '../../services/carrinho.service';
import { FormPagamento } from '../checkout/form-pagamento';
import { PedidoDetalhe } from './pedido-detalhe';
import { etapasDoPedido, mensagemDoStatus } from './pedido-detalhe';

describe('detalhe do pedido: status', () => {
  it('mensagem por status, com recusado orientando o cliente', () => {
    expect(mensagemDoStatus({ status: 'AGUARDANDO_PAGAMENTO', pagamentoStatus: 'PENDENTE' }).titulo).toContain('Aguardando');
    const recusado = mensagemDoStatus({ status: 'AGUARDANDO_PAGAMENTO', pagamentoStatus: 'RECUSADO' });
    expect(recusado.tipo).toBe('erro');
    expect(recusado.texto).toContain('tente novamente');
    expect(mensagemDoStatus({ status: 'PAGO', pagamentoStatus: 'AUTORIZADO' }).tipo).toBe('sucesso');
    const cancelado = mensagemDoStatus({ status: 'CANCELADO', pagamentoStatus: null });
    expect(cancelado.texto).toContain('72 horas');
    expect(cancelado.texto).toContain('crie um novo pedido');
    const estornado = mensagemDoStatus({ status: 'ESTORNADO', pagamentoStatus: 'ESTORNADO' });
    expect(estornado.titulo).toContain('Algo deu errado');
    expect(estornado.texto).toContain('pagamento estornado');
    expect(estornado.texto).toContain('crie um novo pedido');
  });

  it('linha do tempo marca a etapa atual e a recusa', () => {
    expect(etapasDoPedido({ status: 'PAGO', pagamentoStatus: 'AUTORIZADO' }).map((e) => e.estado)).toEqual(['feita', 'feita', 'atual', 'pendente']);
    const recusado = etapasDoPedido({ status: 'AGUARDANDO_PAGAMENTO', pagamentoStatus: 'RECUSADO' });
    expect(recusado[1]).toEqual({ rotulo: 'Pagamento recusado', estado: 'falha' });
    expect(etapasDoPedido({ status: 'CANCELADO', pagamentoStatus: null }).map((e) => e.rotulo)).toEqual(['Pedido recebido', 'Cancelado']);
  });
});

describe('detalhe do pedido: nova tentativa', () => {
  const API = 'http://localhost:8080';
  const PEDIDO_URL = `${API}/me/pedidos/42`;
  const PAGAMENTO_URL = `${PEDIDO_URL}/pagamento`;

  let fixture: ComponentFixture<PedidoDetalhe>;
  let http: HttpTestingController;
  let carrinho: CarrinhoService;
  let router: Router;

  const pedido = (pagamentoStatus: 'RECUSADO' | 'PENDENTE') => ({
    id: 42,
    usuarioId: 7,
    usuarioEmail: 'cliente@example.com',
    status: 'AGUARDANDO_PAGAMENTO' as const,
    pagamentoStatus,
    cupomId: null,
    subtotal: 100,
    desconto: 0,
    frete: 20,
    taxas: 5,
    valorTotal: 125,
    endereco: null,
    items: [{
      id: 8,
      jogoId: 17,
      jogoNome: 'Conjunto de teste',
      imagemUrl: null,
      quantidade: 2,
      precoUnitario: 100,
      totalItem: 200,
    }],
    dataCadastro: '2026-12-10T12:00:00',
  });

  const pagamento = (
    status: PagamentoResponse['status'],
    tipo: PagamentoResponse['tipo'] = 'PIX',
  ): PagamentoResponse => ({
    id: status === 'RECUSADO' ? 1 : 2,
    pedidoId: 42,
    tipo,
    status,
    identificadorTransacao: `tx-${status}`,
    valor: 125,
    dataConfirmacao: null,
    chavePix: null,
    bandeira: null,
    parcelas: null,
    nomeTitular: null,
    ultimosDigitos: null,
    banco: null,
    linhaDigitavel: null,
    dataVencimento: null,
    dataCadastro: '2026-12-10T12:00:00',
  });

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [PedidoDetalhe],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    carrinho = TestBed.inject(CarrinhoService);
    carrinho.limpar();
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(PedidoDetalhe);
    fixture.componentRef.setInput('id', 42);
    fixture.detectChanges();
    http.expectOne(PEDIDO_URL).flush(pedido('RECUSADO'));
    TestBed.tick();
    http.expectOne(PAGAMENTO_URL).flush(pagamento('RECUSADO'));
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
    http.verify({ ignoreCancelled: true });
  });

  it('envia uma nova forma de pagamento e atualiza o pedido após sucesso', () => {
    const root = fixture.nativeElement as HTMLElement;
    const botao = root.querySelector<HTMLButtonElement>('.nova-tentativa button')!;
    expect(botao.disabled).toBe(true);

    const form = fixture.debugElement.query(By.directive(FormPagamento)).componentInstance as FormPagamento;
    form.escolher('BOLETO');
    fixture.detectChanges();

    expect(botao.disabled).toBe(false);
    botao.click();
    fixture.detectChanges();
    botao.click();

    const requisicao = http.expectOne(PAGAMENTO_URL);
    expect(requisicao.request.method).toBe('POST');
    expect(requisicao.request.body).toEqual({ tipo: 'BOLETO' });
    expect(botao.getAttribute('aria-busy')).toBe('true');

    requisicao.flush(pagamento('PENDENTE', 'BOLETO'));
    fixture.detectChanges();
    expect(root.querySelector('.nova-tentativa')).toBeNull();

    http.expectOne(PEDIDO_URL).flush(pedido('PENDENTE'));
    TestBed.tick();
    http.expectOne(PAGAMENTO_URL).flush(pagamento('PENDENTE', 'BOLETO'));
    fixture.detectChanges();
    expect(root.textContent).toContain('Aguardando a confirmação do pagamento.');
  });

  it('mantém a opção de tentar novamente e mostra o erro da API', () => {
    const form = fixture.debugElement.query(By.directive(FormPagamento)).componentInstance as FormPagamento;
    form.escolher('PIX');
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.nova-tentativa button')!.click();
    http.expectOne(PAGAMENTO_URL).flush(
      { detail: 'Já existe pagamento para este pedido' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(root.querySelector('.nova-tentativa')).not.toBeNull();
    expect(root.textContent).toContain('Já existe pagamento para este pedido');
  });

  it('restaura os itens do pedido cancelado e abre o carrinho', () => {
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.atualizar button')!.click();

    http.expectOne(PEDIDO_URL).flush({
      ...pedido('RECUSADO'),
      status: 'CANCELADO',
      pagamentoStatus: null,
    });
    fixture.detectChanges();

    expect(root.textContent).toContain('Este pedido não pode mais ser pago.');
    expect(root.textContent).toContain('72 horas');
    [...root.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.includes('Criar novo pedido'))!
      .click();

    expect(carrinho.itens()).toEqual([{ jogoId: 17, quantidade: 2 }]);
    expect(router.navigate).toHaveBeenCalledWith(['/carrinho']);
  });

  it('pede confirmação antes de substituir um carrinho existente', () => {
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    carrinho.adicionar(33, 1);
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.atualizar button')!.click();

    http.expectOne(PEDIDO_URL).flush({
      ...pedido('RECUSADO'),
      status: 'CANCELADO',
      pagamentoStatus: null,
    });
    fixture.detectChanges();

    [...root.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.includes('Criar novo pedido'))!
      .click();
    fixture.detectChanges();
    expect(root.textContent).toContain('O carrinho atual será substituído');
    expect(carrinho.itens()).toEqual([{ jogoId: 33, quantidade: 1 }]);
    expect(router.navigate).not.toHaveBeenCalled();

    [...root.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.includes('Manter carrinho'))!
      .click();
    fixture.detectChanges();
    expect(carrinho.itens()).toEqual([{ jogoId: 33, quantidade: 1 }]);

    [...root.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.includes('Criar novo pedido'))!
      .click();
    fixture.detectChanges();
    [...root.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.includes('Substituir e continuar'))!
      .click();

    expect(carrinho.itens()).toEqual([{ jogoId: 17, quantidade: 2 }]);
    expect(router.navigate).toHaveBeenCalledWith(['/carrinho']);
  });

  it('restaura os itens do pedido estornado e abre o carrinho', () => {
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.atualizar button')!.click();

    http.expectOne(PEDIDO_URL).flush({
      ...pedido('RECUSADO'),
      status: 'ESTORNADO',
      pagamentoStatus: 'ESTORNADO',
    });
    fixture.detectChanges();
    http.expectOne(PAGAMENTO_URL).flush(pagamento('ESTORNADO'));
    fixture.detectChanges();

    expect(root.textContent).toContain('Algo deu errado com este pedido.');
    expect(root.textContent).toContain('O pedido foi cancelado e o pagamento estornado.');
    [...root.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.includes('Criar novo pedido'))!
      .click();

    expect(carrinho.itens()).toEqual([{ jogoId: 17, quantidade: 2 }]);
    expect(router.navigate).toHaveBeenCalledWith(['/carrinho']);
  });
});
