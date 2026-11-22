import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';

export interface JogoDesejo {
  id: number;
  nome: string;
  preco: number;
}

export interface ListaDesejos {
  id: number;
  usuarioId: number | null;
  usuarioEmail: string | null;
  jogos: JogoDesejo[];
  dataCadastro: string;
}

@Injectable({ providedIn: 'root' })
export class ListaDesejosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/me/lista-desejos`;

  findMinhaLista(): Observable<ListaDesejos> {
    return this.http.get<ListaDesejos>(this.apiUrl);
  }

  adicionar(jogoId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${jogoId}`, null);
  }

  remover(jogoId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${jogoId}`);
  }
}
