import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Pedido } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class PedidoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/pedidos`;

  // Atenção: o PedidoResource usa o parâmetro "size" (não "pageSize") e devolve lista simples.
  findAll(page = 0, size = 200): Observable<Pedido[]> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Pedido[]>(this.apiUrl, { params });
  }

  findById(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.apiUrl}/${id}`);
  }

  // Pagamentos são simulados no backend (PagamentoResource).
  simularPagamento(pedidoId: number, acao: 'confirmar' | 'recusar' | 'estornar' | 'envio' | 'entrega'): Observable<unknown> {
    return this.http.post(`${API_URL}/admin/pagamentos/pedidos/${pedidoId}/simular-${acao}`, null);
  }
}
