import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { Pedido } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({ providedIn: 'root' })
export class PedidoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/pedidos`;

  findPage(page: number, pageSize: number): Observable<PageResponse<Pedido>> {
    return this.http.get<PageResponse<Pedido>>(this.apiUrl, { params: paramsPagina(page, pageSize) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<Pedido[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  findById(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.apiUrl}/${id}`);
  }

  // Pagamentos são simulados no backend (PagamentoResource).
  simularPagamento(pedidoId: number, acao: 'confirmar' | 'recusar' | 'estornar' | 'envio' | 'entrega'): Observable<unknown> {
    return this.http.post(`${API_URL}/admin/pagamentos/pedidos/${pedidoId}/simular-${acao}`, null);
  }
}
