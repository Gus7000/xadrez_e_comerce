import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Previa } from '../../models/checkout.model';
import { CHAVE_CARRINHO, CarrinhoService } from '../../services/carrinho.service';
import { Checkout } from './checkout';
import { ESPERA_PREVIA_MS } from './previa-pedido';

const API = 'http://localhost:8080';
const ENDERECO = { id: 5, rua: 'Rua A', numero: '1', complemento: '', bairro: 'Centro', cep: '77000-000', cidadeId: 1, cidade: 'Palmas', codigoIbge: '1', estado: { id: 1, uf: 'TO', nome: 'Tocantins' }, dataCadastro: '' };
const PERFIL = { id: 1, nome: 'Cliente', email: 'c@x', cpf: '52998224725', telefone: '(63) 99999-9999', cadastroCompleto: true };

/** Valores de propósito "incoerentes": se o front somasse, o total não seria 1,00. */
function previa(extra: Partial<Previa> = {}): Previa {
  return {
    items: [{ jogoId: 1, jogoNome: 'Clássico', imagemUrl: null, quantidade: 2, precoUnitario: 100, totalItem: 200, estoqueDisponivel: 5 }],
    subtotal: 200, desconto: 0, frete: 20, taxas: 10, valorTotal: 1, cupom: null, cadastroCompleto: true, pendencias: [], ...extra,
  };
}

describe('Checkout', () => {
  let fixture: ComponentFixture<Checkout>;
  let http: HttpTestingController;
  let carrinho: CarrinhoService;

  const avancar = (ms = ESPERA_PREVIA_MS) => { TestBed.tick(); vi.advanceTimersByTime(ms); };
  const previas = () => http.match((r) => r.url === `${API}/me/pedidos/previa`);
  const responderPrevia = (p: Previa = previa()) => {
    const reqs = previas();
    expect(reqs.length).toBe(1);
    reqs[0].flush(p);
    TestBed.tick();
    return reqs[0];
  };
  const escolherPix = () => {
    const c = fixture.componentInstance;
    c.pagamento.set({ tipo: 'PIX' });
    TestBed.tick();
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify([{ jogoId: 1, quantidade: 2 }]));
    await TestBed.configureTestingModule({
      imports: [Checkout],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    carrinho = TestBed.inject(CarrinhoService);
    fixture = TestBed.createComponent(Checkout);
    fixture.detectChanges();
    http.expectOne(`${API}/me`).flush(PERFIL);
    http.expectOne(`${API}/me/enderecos`).flush([ENDERECO]);
    avancar();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify({ ignoreCancelled: true });
  });

  it('pede a prévia com o endereço escolhido e mostra os valores da API sem somar', () => {
    const req = responderPrevia();
    expect(req.request.body).toEqual({ items: [{ jogoId: 1, quantidade: 2 }], enderecoId: 5, cupomCodigo: null });
    fixture.detectChanges();
    const total = (fixture.nativeElement as HTMLElement).querySelector('app-resumo-valores .total dd')!.textContent!.replace(/\D/g, '');
    expect(total).toBe('100');           // valorTotal da API (1,00)
    expect(total).not.toBe('23000');     // o que daria somando subtotal + frete + taxas
  });

  it('refaz a prévia a cada mudança de quantidade e cancela a anterior', () => {
    responderPrevia();
    carrinho.alterarQuantidade(1, 3, 5);
    avancar(100);
    carrinho.alterarQuantidade(1, 4, 5);
    avancar(); // espera completa depois da última mudança: uma só requisição
    const req = responderPrevia(previa({ subtotal: 400 }));
    expect(req.request.body.items).toEqual([{ jogoId: 1, quantidade: 4 }]);

    carrinho.alterarQuantidade(1, 2, 5);
    avancar();
    const emVoo = previas()[0];
    carrinho.alterarQuantidade(1, 1, 5);
    avancar();
    expect(emVoo.cancelled).toBe(true); // switchMap cancelou a anterior
    responderPrevia();
  });

  it('refaz a prévia ao trocar de endereço e ao aplicar cupom (depois de validar)', () => {
    responderPrevia();
    const c = fixture.componentInstance;
    c.enderecoId.set(9);
    avancar();
    expect(responderPrevia().request.body.enderecoId).toBe(9);

    c.cupomDigitado.set('CUPOM_FIXO_10');
    c.aplicarCupom();
    const validar = http.expectOne(`${API}/me/cupons/validar`);
    expect(validar.request.body).toEqual({ codigo: 'CUPOM_FIXO_10', items: [{ jogoId: 1, quantidade: 2 }] });
    validar.flush({ codigo: 'CUPOM_FIXO_10', tipo: 'FIXO', valor: 10, desconto: 10, freteGratis: false, dataValidade: null });
    avancar();
    expect(responderPrevia().request.body.cupomCodigo).toBe('CUPOM_FIXO_10');
  });

  it('cupom inválido mostra o texto da API e não refaz a prévia', () => {
    responderPrevia();
    const c = fixture.componentInstance;
    c.cupomDigitado.set('NAOEXISTE');
    c.aplicarCupom();
    http.expectOne(`${API}/me/cupons/validar`).flush({ detail: 'Cupom não encontrado.' }, { status: 404, statusText: 'Not Found' });
    avancar();
    expect(c.erroCupom()).toBe('Cupom não encontrado.');
    expect(previas().length).toBe(0);
  });

  it('Finalizar fica bloqueado enquanto houver pendências', () => {
    responderPrevia(previa({ pendencias: ['Clássico: só restam 1 unidade.'] }));
    escolherPix();
    const c = fixture.componentInstance;
    expect(c.podeFinalizar()).toBe(false);
    c.finalizar();
    http.expectNone(`${API}/me/pedidos`);
    fixture.detectChanges();
    const botao = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.finalizar')!;
    expect(botao.disabled).toBe(true);
  });

  it('Finalizar fica bloqueado enquanto a prévia está desatualizada', () => {
    responderPrevia();
    escolherPix();
    const c = fixture.componentInstance;
    expect(c.podeFinalizar()).toBe(true);
    carrinho.alterarQuantidade(1, 3, 5);
    TestBed.tick();
    expect(c.podeFinalizar()).toBe(false);
    avancar();
    responderPrevia();
  });

  it('clique duplo cria um pedido só; o carrinho é limpo depois do pedido criado e antes do pagamento', () => {
    responderPrevia();
    escolherPix();
    const c = fixture.componentInstance;
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    c.finalizar();
    c.finalizar();
    const criar = http.expectOne(`${API}/me/pedidos`);
    expect(criar.request.body).toEqual({ items: [{ jogoId: 1, quantidade: 2 }], enderecoId: 5, cupomCodigo: null });
    expect(carrinho.itens().length).toBe(1); // ainda não foi criado

    criar.flush({ id: 42 });
    expect(carrinho.itens()).toEqual([]);
    const pagar = http.expectOne(`${API}/me/pedidos/42/pagamento`);
    expect(pagar.request.body).toEqual({ tipo: 'PIX' });
    pagar.flush({ id: 1, pedidoId: 42, status: 'PENDENTE' });
    expect(navegar).toHaveBeenCalledWith(['/conta/pedidos', 42], { state: { recemCriado: true }, replaceUrl: true });
  });

  it('se o pedido não é criado, o carrinho fica e a mensagem da API aparece', () => {
    responderPrevia();
    escolherPix();
    const c = fixture.componentInstance;
    c.finalizar();
    http.expectOne(`${API}/me/pedidos`).flush('Complete nome, CPF e telefone em Minha conta.', { status: 400, statusText: 'Bad Request' });
    expect(carrinho.itens().length).toBe(1);
    expect(c.erroFinal()).toBe('Complete nome, CPF e telefone em Minha conta.');
    expect(c.enviando()).toBe(false);
    avancar();
    responderPrevia();
  });

  it('pagamento recusado na criação leva ao pedido com a mensagem, sem pôr nada na URL', () => {
    responderPrevia();
    escolherPix();
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance.finalizar();
    http.expectOne(`${API}/me/pedidos`).flush({ id: 7 });
    http.expectOne(`${API}/me/pedidos/7/pagamento`).flush({ detail: 'Pagamento já registrado.' }, { status: 409, statusText: 'Conflict' });
    expect(navegar).toHaveBeenCalledWith(['/conta/pedidos', 7], { state: { recemCriado: true, erroPagamento: 'Pagamento já registrado.' }, replaceUrl: true });
  });

  it('com o formulário de dados na página, a pendência de cadastro aponta para ele', () => {
    fixture.componentInstance.perfil.set({ ...PERFIL, cpf: null, cadastroCompleto: false } as never);
    responderPrevia(previa({ pendencias: ['Complete nome, CPF e telefone em Minha conta.', 'Clássico: esgotado.'] }));
    const c = fixture.componentInstance;
    expect(c.avisos()).toEqual([
      { texto: 'Preencha seus dados acima, em Entrega.', irParaDados: true },
      { texto: 'Clássico: esgotado.', irParaDados: false },
    ]);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).querySelector('.avisos')!.textContent!;
    expect(texto).not.toContain('Minha conta');
    expect(c.podeFinalizar()).toBe(false);
  });
});
