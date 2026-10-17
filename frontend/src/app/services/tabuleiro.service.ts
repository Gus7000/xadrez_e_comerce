import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { Tabuleiro, TabuleiroRequest } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({ providedIn: 'root' })
export class TabuleiroService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/tabuleiro`;

  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<Tabuleiro>> {
    return this.http.get<PageResponse<Tabuleiro>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<Tabuleiro[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  findById(id: number | string): Observable<Tabuleiro> {
    return this.http.get<Tabuleiro>(`${this.apiUrl}/${id}`);
  }

  create(dto: TabuleiroRequest): Observable<Tabuleiro> {
    return this.http.post<Tabuleiro>(this.apiUrl, dto);
  }

  update(id: number, dto: TabuleiroRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
