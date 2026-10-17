import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { JogoXadrez, JogoXadrezRequest } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({ providedIn: 'root' })
export class JogoXadrezService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/jogo-xadrez`;

  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<JogoXadrez>> {
    return this.http.get<PageResponse<JogoXadrez>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<JogoXadrez[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  findById(id: number | string): Observable<JogoXadrez> {
    return this.http.get<JogoXadrez>(`${this.apiUrl}/${id}`);
  }

  create(dto: JogoXadrezRequest): Observable<JogoXadrez> {
    return this.http.post<JogoXadrez>(this.apiUrl, dto);
  }

  update(id: number, dto: JogoXadrezRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
