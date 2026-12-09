import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AcompanhamentoPedido, ESPERAS_S, pagamentoEmAndamento } from './acompanhamento-pedido';

@Component({ selector: 'app-host', template: '', providers: [AcompanhamentoPedido] })
class Host { readonly a = inject(AcompanhamentoPedido); }

const URL = 'http://localhost:8080/me/pedidos/42';
const pedido = (status: string, pagamentoStatus: string | null) => ({ id: 42, status, pagamentoStatus, items: [] });

describe('AcompanhamentoPedido', () => {
  let http: HttpTestingController;
  let a: AcompanhamentoPedido;
  let oculto = false;

  beforeEach(() => {
    vi.useFakeTimers();
    oculto = false;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculto });
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    a = TestBed.createComponent(Host).componentInstance.a;
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
    delete (document as { hidden?: boolean }).hidden;
  });

  const segundos = (s: number) => vi.advanceTimersByTime(s * 1000);

  it('consulta com esperas crescentes enquanto o pagamento está pendente e para no status final', () => {
    a.iniciar(42);
    http.expectOne(URL).flush(pedido('AGUARDANDO_PAGAMENTO', 'PENDENTE'));
    segundos(1.9);
    http.expectNone(URL);
    segundos(0.1);
    http.expectOne(URL).flush(pedido('AGUARDANDO_PAGAMENTO', 'PENDENTE'));
    segundos(3.9);
    http.expectNone(URL);
    segundos(0.1);
    http.expectOne(URL).flush(pedido('PAGO', 'AUTORIZADO'));
    expect(a.acompanhando()).toBe(false);
    segundos(600);
    http.expectNone(URL);
  });

  it('pagamento recusado é final, mesmo com o pedido ainda aguardando pagamento', () => {
    expect(pagamentoEmAndamento({ status: 'AGUARDANDO_PAGAMENTO', pagamentoStatus: 'RECUSADO' })).toBe(false);
    a.iniciar(42);
    http.expectOne(URL).flush(pedido('AGUARDANDO_PAGAMENTO', 'RECUSADO'));
    segundos(600);
    http.expectNone(URL);
  });

  it('para quando a aba fica oculta e volta a consultar quando ela reaparece', () => {
    a.iniciar(42);
    http.expectOne(URL).flush(pedido('AGUARDANDO_PAGAMENTO', 'PENDENTE'));
    oculto = true;
    document.dispatchEvent(new Event('visibilitychange'));
    segundos(600);
    http.expectNone(URL);
    oculto = false;
    document.dispatchEvent(new Event('visibilitychange'));
    http.expectOne(URL).flush(pedido('PAGO', 'AUTORIZADO'));
  });

  it('desiste depois de uns 2 minutos e "Atualizar" consulta na hora', () => {
    a.iniciar(42);
    http.expectOne(URL).flush(pedido('AGUARDANDO_PAGAMENTO', 'PENDENTE'));
    for (const s of ESPERAS_S) {
      segundos(s);
      http.expectOne(URL).flush(pedido('AGUARDANDO_PAGAMENTO', 'PENDENTE'));
    }
    expect(ESPERAS_S.reduce((t, s) => t + s, 0)).toBeGreaterThanOrEqual(120);
    expect(a.esgotou()).toBe(true);
    segundos(600);
    http.expectNone(URL);
    a.atualizar();
    http.expectOne(URL).flush(pedido('AGUARDANDO_PAGAMENTO', 'PENDENTE'));
    expect(a.esgotou()).toBe(false);
    expect(a.acompanhando()).toBe(true);
    TestBed.resetTestingModule(); // destrói o host: o timer agendado é cancelado
    segundos(600);
  });
});
