import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { Cupom, CupomRequest } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({ providedIn: 'root' })
export class CupomService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/cupom`;

  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<Cupom>> {
    return this.http.get<PageResponse<Cupom>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<Cupom[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  findById(id: number | string): Observable<Cupom> {
    return this.http.get<Cupom>(`${this.apiUrl}/${id}`);
  }

  create(dto: CupomRequest): Observable<Cupom> {
    return this.http.post<Cupom>(this.apiUrl, dto);
  }

  update(id: number, dto: CupomRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
