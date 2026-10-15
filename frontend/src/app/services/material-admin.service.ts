import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { MaterialAdmin } from '../models/admin.model';

// CRUD de material pela rota protegida /admin/material.
// (O MaterialService antigo usa /cliente/material, só leitura, e continua sendo usado nos selects.)
@Injectable({ providedIn: 'root' })
export class MaterialAdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/material`;

  findAll(): Observable<MaterialAdmin[]> {
    return this.http.get<MaterialAdmin[]>(this.apiUrl);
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
