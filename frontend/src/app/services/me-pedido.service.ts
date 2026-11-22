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
}
