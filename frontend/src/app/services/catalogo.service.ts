import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { JogoCliente } from '../models/cliente.model';

@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/cliente/jogo-xadrez`;

  findTodos(): Observable<JogoCliente[]> {
    return this.http.get<JogoCliente[]>(this.apiUrl);
  }

  findById(id: number | string): Observable<JogoCliente> {
    return this.http.get<JogoCliente>(`${this.apiUrl}/${id}`);
  }
}

