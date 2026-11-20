import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { EnumItem } from '../models/admin.model';

// Enums do backend expostos em rotas públicas /cliente/* (somente leitura).
@Injectable({ providedIn: 'root' })
export class DominioService {
  private readonly http = inject(HttpClient);

  cores(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(`${API_URL}/cliente/cor`);
  }

  tiposPeca(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(`${API_URL}/cliente/tipo-peca`);
  }

  mecanismos(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(`${API_URL}/cliente/mecanismo`);
  }

  modosTempo(): Observable<EnumItem[]> {
    return this.http.get<EnumItem[]>(`${API_URL}/cliente/modo-tempo`);
  }
}
