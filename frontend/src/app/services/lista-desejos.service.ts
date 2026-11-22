import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { API_URL } from '../core/api';
import { CatalogoService } from './catalogo.service';

export interface JogoDesejo {
  id: number;
  nome: string;
  preco: number;
  imagemPrincipalUrl: string | null;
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
  private readonly catalogo = inject(CatalogoService);
  private readonly apiUrl = `${API_URL}/me/lista-desejos`;

  findMinhaLista(): Observable<ListaDesejos> {
    return forkJoin({
      lista: this.http.get<ListaDesejos>(this.apiUrl),
      jogos: this.catalogo.findTodos(),
    }).pipe(
      map(({ lista, jogos }) => ({
        ...lista,
        jogos: lista.jogos.map((jogo) => ({
          ...jogo,
          imagemPrincipalUrl: jogos.find((item) => item.id === jogo.id)?.imagemPrincipalUrl ?? null,
        })),
      }))
    );
  }

  adicionar(jogoId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${jogoId}`, null);
  }

  remover(jogoId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${jogoId}`);
  }
}
