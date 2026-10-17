import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { MaterialAdmin } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

// CRUD de material pela rota protegida /admin/material.
// (O MaterialService antigo usa /cliente/material, só leitura, e continua sendo usado nos selects.)
@Injectable({ providedIn: 'root' })
export class MaterialAdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/material`;

  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<MaterialAdmin>> {
    return this.http.get<PageResponse<MaterialAdmin>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<MaterialAdmin[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  create(nome: string): Observable<MaterialAdmin> {
    return this.http.post<MaterialAdmin>(this.apiUrl, { nome });
  }

  update(id: number, nome: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}`, { nome });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
