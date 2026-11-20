import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_URL } from '../core/api';
import { PAGE_SIZE_TODOS } from '../core/paginacao';
import { JogoXadrezService } from './jogo-xadrez.service';
import { PedidoService } from './pedido.service';

// Contrato das listagens admin: page/pageSize/q na query e PageResponse na resposta
describe('Paginação dos services admin', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('findPage envia page, pageSize e q (sem espaços)', () => {
    let total = 0;
    TestBed.inject(JogoXadrezService).findPage(2, 5, '  madeira ').subscribe((r) => (total = r.totalItems));

    const req = http.expectOne((r) => r.url === `${API_URL}/admin/jogo-xadrez`);
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('pageSize')).toBe('5');
    expect(req.request.params.get('q')).toBe('madeira');
    req.flush({ items: [], page: 2, pageSize: 5, totalItems: 11, totalPages: 3 });
    expect(total).toBe(11);
  });

  it('findPage não envia q vazio', () => {
    TestBed.inject(JogoXadrezService).findPage(0, 10, '   ').subscribe();
    const req = http.expectOne((r) => r.url === `${API_URL}/admin/jogo-xadrez`);
    expect(req.request.params.has('q')).toBe(false);
    req.flush({ items: [], page: 0, pageSize: 10, totalItems: 0, totalPages: 0 });
  });

  it('findTodos de pedidos usa pageSize (não "size") e devolve só os items', () => {
    let ids: number[] = [];
    TestBed.inject(PedidoService).findTodos().subscribe((l) => (ids = l.map((p) => p.id)));

    const req = http.expectOne((r) => r.url === `${API_URL}/admin/pedidos`);
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('pageSize')).toBe(String(PAGE_SIZE_TODOS));
    expect(req.request.params.has('size')).toBe(false);
    req.flush({ items: [{ id: 9 }, { id: 8 }], page: 0, pageSize: PAGE_SIZE_TODOS, totalItems: 2, totalPages: 1 });
    expect(ids).toEqual([9, 8]);
  });
});
