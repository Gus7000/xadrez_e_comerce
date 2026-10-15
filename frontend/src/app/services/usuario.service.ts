import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Usuario } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/usuarios`;

  // Lista vem do Keycloak (KeycloakAdminService) cruzada com a tabela local de usuários.
  findAll(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.apiUrl);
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
