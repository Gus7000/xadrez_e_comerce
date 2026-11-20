import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from '../core/api';
import { Usuario } from '../models/admin.model';
import { PAGE_SIZE_TODOS, paramsPagina } from '../core/paginacao';
import { PageResponse } from '../models/page-response.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/usuarios`;

  // Lista vem do Keycloak (paginada lá) cruzada com a tabela local de usuários.
  findPage(page: number, pageSize: number, q?: string): Observable<PageResponse<Usuario>> {
    return this.http.get<PageResponse<Usuario>>(this.apiUrl, { params: paramsPagina(page, pageSize, q) });
  }

  // Lista inteira (KPIs, kanban e selects dos formulários)
  findTodos(): Observable<Usuario[]> {
    return this.findPage(0, PAGE_SIZE_TODOS).pipe(map((r) => r.items));
  }

  promover(identificador: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${identificador}/promover`, null);
  }

  removerAdmin(identificador: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${identificador}/remover`, null);
  }

  delete(identificador: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${identificador}`);
  }
}
