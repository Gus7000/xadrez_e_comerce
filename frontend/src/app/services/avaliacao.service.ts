import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Avaliacao, AvaliacaoRequest, AvaliacaoUpdate, MinhaAvaliacao, OrdenacaoAvaliacao, ResumoAvaliacoes } from '../models/avaliacao.model';
import { PageResponse } from '../models/page-response.model';

/** Avaliações na loja: leitura pública (/cliente) e as do usuário logado (/me, role CLIENTE). */
@Injectable({ providedIn: 'root' })
export class AvaliacaoService {
  private readonly http = inject(HttpClient);

  listar(jogoId: number, page: number, pageSize: number, ordenacao: OrdenacaoAvaliacao): Observable<PageResponse<Avaliacao>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize).set('ordenacao', ordenacao);
    return this.http.get<PageResponse<Avaliacao>>(`${API_URL}/cliente/jogo-xadrez/${jogoId}/avaliacoes`, { params });
  }

  resumo(jogoId: number): Observable<ResumoAvaliacoes> {
    return this.http.get<ResumoAvaliacoes>(`${API_URL}/cliente/jogo-xadrez/${jogoId}/avaliacoes/resumo`);
  }

  minha(jogoId: number): Observable<MinhaAvaliacao> {
    return this.http.get<MinhaAvaliacao>(`${API_URL}/me/avaliacoes/jogo/${jogoId}`);
  }

  criar(dto: AvaliacaoRequest): Observable<Avaliacao> {
    return this.http.post<Avaliacao>(`${API_URL}/me/avaliacoes`, dto);
  }

  atualizar(id: number, dto: AvaliacaoUpdate): Observable<Avaliacao> {
    return this.http.put<Avaliacao>(`${API_URL}/me/avaliacoes/${id}`, dto);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/me/avaliacoes/${id}`);
  }
}
