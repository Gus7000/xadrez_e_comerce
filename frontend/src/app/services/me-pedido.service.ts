import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Pedido } from '../models/admin.model';
import { CupomValidacao, ItemPedidoRequest, PagamentoRequest, PagamentoResponse, Previa, PedidoRequest } from '../models/checkout.model';

/** Pedidos do cliente logado (/me/pedidos). Nenhum valor é calculado aqui: tudo vem da API. */
@Injectable({ providedIn: 'root' })
export class MePedidoService {
  private readonly http = inject(HttpClient);

  findTodos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${API_URL}/me/pedidos`, { params: { page: 0, size: 100 } });
  }

  findById(id: number | string): Observable<Pedido> {
    return this.http.get<Pedido>(`${API_URL}/me/pedidos/${id}`);
  }

  /** POST /me/pedidos/previa: totais e pendências, sem gravar nada. */
  previa(corpo: PedidoRequest): Observable<Previa> {
    return this.http.post<Previa>(`${API_URL}/me/pedidos/previa`, corpo);
  }

  /** POST /me/cupons/validar. */
  validarCupom(codigo: string, items: ItemPedidoRequest[]): Observable<CupomValidacao> {
    return this.http.post<CupomValidacao>(`${API_URL}/me/cupons/validar`, { codigo, items });
  }

  /** POST /me/pedidos: o mesmo corpo da prévia (enderecoId obrigatório aqui). 201 com o pedido. */
  criar(corpo: PedidoRequest): Observable<Pedido> {
    return this.http.post<Pedido>(`${API_URL}/me/pedidos`, corpo);
  }

  /** POST /me/pedidos/{id}/pagamento. Só os campos do DTO do tipo escolhido. */
  pagar(pedidoId: number, pagamento: PagamentoRequest): Observable<PagamentoResponse> {
    return this.http.post<PagamentoResponse>(`${API_URL}/me/pedidos/${pedidoId}/pagamento`, pagamento);
  }

  /** GET /me/pedidos/{id}/pagamento (404 quando ainda não há pagamento). */
  pagamento(pedidoId: number): Observable<PagamentoResponse> {
    return this.http.get<PagamentoResponse>(`${API_URL}/me/pedidos/${pedidoId}/pagamento`);
  }

  /** POST /me/pedidos/{id}/cancelar: sem corpo, 204. A API decide se cancela, estorna ou recusa. */
  cancelar(id: number): Observable<void> {
    return this.http.post<void>(`${API_URL}/me/pedidos/${id}/cancelar`, null);
  }
}
