import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../core/api';
import { Imagem } from '../models/admin.model';

export interface MeuPerfil {
  id: number;
  email: string;
  nome: string;
  fotoUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class MeService {
  private readonly http = inject(HttpClient);
  readonly fotoUrl = signal<string | null>(null);

  perfil(): Observable<MeuPerfil> {
    return this.http.get<MeuPerfil>(`${API_URL}/me`).pipe(
      tap((perfil) => this.fotoUrl.set(perfil.fotoUrl))
    );
  }

  // Estado compartilhado: as cascas (admin e cliente) só leem fotoUrl; recriar um
  // componente não zera a foto. Só limpa quando a sessão não vale mais (401/403);
  // falha passageira (rede, 5xx) mantém a última foto conhecida.
  carregar(): void {
    this.http.get<MeuPerfil>(`${API_URL}/me`).subscribe({
      next: (perfil) => this.fotoUrl.set(perfil.fotoUrl),
      error: (e: HttpErrorResponse) => {
        if (e.status === 401 || e.status === 403) this.fotoUrl.set(null);
      },
    });
  }

  enviarFoto(arquivo: File): Observable<Imagem> {
    const dados = new FormData();
    dados.append('arquivo', arquivo, arquivo.name);
    return this.http.put<Imagem>(`${API_URL}/me/foto`, dados).pipe(
      tap((imagem) => this.fotoUrl.set(imagem.url))
    );
  }

  removerFoto(): Observable<void> {
    return this.http.delete<void>(`${API_URL}/me/foto`).pipe(
      tap(() => this.fotoUrl.set(null))
    );
  }
}
