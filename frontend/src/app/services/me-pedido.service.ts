import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Pedido } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class MePedidoService {
  private readonly http = inject(HttpClient);

  findTodos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${API_URL}/me/pedidos`, {
      params: { page: 0, size: 100 },
    });
  }

  /** POST /me/pedidos/{id}/cancelar: 204. A API decide se cancela, estorna ou recusa (400 com mensagem). */
  cancelar(id: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/me/pedidos/${id}/cancelar`, null);
  }
}
