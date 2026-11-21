import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api';
import { Imagem } from '../models/admin.model';

export type DonoImagem = 'tabuleiro' | 'kit-peca' | 'relogio' | 'jogo-xadrez';

@Injectable({ providedIn: 'root' })
export class ImagemService {
  private readonly http = inject(HttpClient);

  listar(dono: DonoImagem, id: number): Observable<Imagem[]> {
    return this.http.get<Imagem[]>(`${API_URL}/admin/${dono}/${id}/imagens`);
  }

  enviar(dono: DonoImagem, id: number, arquivo: File): Observable<Imagem> {
    const dados = new FormData();
    dados.append('arquivo', arquivo, arquivo.name);
    return this.http.post<Imagem>(`${API_URL}/admin/${dono}/${id}/imagens`, dados);
  }

  definirPrincipal(dono: DonoImagem, id: number, imagemId: number): Observable<Imagem> {
    return this.http.patch<Imagem>(`${API_URL}/admin/${dono}/${id}/imagens/${imagemId}/principal`, null);
  }

  excluir(dono: DonoImagem, id: number, imagemId: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/admin/${dono}/${id}/imagens/${imagemId}`);
  }

  url(urlOuId: string | number): string {
    const url = typeof urlOuId === 'number' ? `/imagens/${urlOuId}` : urlOuId;
    return url.startsWith('http') ? url : `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  }
}
