import { HttpClient } from '@angular/common/http';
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
  readonly perfilAtual = signal<MeuPerfil | null>(null);
  private carregamentoEmCurso = false;

  perfil(): Observable<MeuPerfil> {
    if (this.perfilAtual()) {
      return new Observable((subscriber) => {
        subscriber.next(this.perfilAtual()!);
        subscriber.complete();
      });
    }
    return this.http.get<MeuPerfil>(`${API_URL}/me`).pipe(
      tap((perfil) => this.aplicarPerfil(perfil))
    );
  }

  carregar(): void {
    if (this.carregamentoEmCurso) return;
    this.carregamentoEmCurso = true;
    this.http.get<MeuPerfil>(`${API_URL}/me`).subscribe({
      next: (perfil) => {
        this.aplicarPerfil(perfil);
        this.carregamentoEmCurso = false;
      },
      error: () => {
        this.perfilAtual.set(null);
        this.fotoUrl.set(null);
        this.carregamentoEmCurso = false;
      },
    });
  }

  enviarFoto(arquivo: File): Observable<Imagem> {
    const dados = new FormData();
    dados.append('arquivo', arquivo, arquivo.name);
    return this.http.put<Imagem>(`${API_URL}/me/foto`, dados).pipe(
      tap((imagem) => {
        this.fotoUrl.set(imagem.url);
        const perfil = this.perfilAtual();
        if (perfil) this.perfilAtual.set({ ...perfil, fotoUrl: imagem.url });
      })
    );
  }

  removerFoto(): Observable<void> {
    return this.http.delete<void>(`${API_URL}/me/foto`).pipe(
      tap(() => {
        this.fotoUrl.set(null);
        const perfil = this.perfilAtual();
        if (perfil) this.perfilAtual.set({ ...perfil, fotoUrl: null });
      })
    );
  }

  private aplicarPerfil(perfil: MeuPerfil): void {
    this.perfilAtual.set(perfil);
    this.fotoUrl.set(perfil.fotoUrl);
  }
}
