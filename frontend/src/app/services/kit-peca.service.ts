import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { KitPeca, KitPecaRequest } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({ providedIn: 'root' })
export class KitPecaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/kit-peca`;

  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<KitPeca>> {
    return this.http.get<PageResponse<KitPeca>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<KitPeca[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  findById(id: number | string): Observable<KitPeca> {
    return this.http.get<KitPeca>(`${this.apiUrl}/${id}`);
  }

  create(dto: KitPecaRequest): Observable<KitPeca> {
    return this.http.post<KitPeca>(this.apiUrl, dto);
  }

  update(id: number, dto: KitPecaRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
