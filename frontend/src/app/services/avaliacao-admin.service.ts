import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { AvaliacaoAdmin } from '../models/avaliacao.model';
import { PageResponse } from '../models/page-response.model';

export interface FiltroAvaliacoes { jogoId?: number | null; nota?: number | null }

/** Moderação de avaliações (role ADMIN). */
@Injectable({ providedIn: 'root' })
export class AvaliacaoAdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/avaliacoes`;

  findPage(page: number, pageSize: number, filtro: FiltroAvaliacoes = {}): Observable<PageResponse<AvaliacaoAdmin>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (filtro.jogoId != null) params = params.set('jogoId', filtro.jogoId);
    if (filtro.nota != null) params = params.set('nota', filtro.nota);
    return this.http.get<PageResponse<AvaliacaoAdmin>>(this.apiUrl, { params });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
