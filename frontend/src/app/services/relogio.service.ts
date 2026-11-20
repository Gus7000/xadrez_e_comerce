import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { Relogio, RelogioRequest } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({ providedIn: 'root' })
export class RelogioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/relogio`;

  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<Relogio>> {
    return this.http.get<PageResponse<Relogio>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<Relogio[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  findById(id: number | string): Observable<Relogio> {
    return this.http.get<Relogio>(`${this.apiUrl}/${id}`);
  }

  create(dto: RelogioRequest): Observable<Relogio> {
    return this.http.post<Relogio>(this.apiUrl, dto);
  }

  update(id: number, dto: RelogioRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
