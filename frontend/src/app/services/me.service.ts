import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../core/api';
import { Imagem } from '../models/admin.model';

/** GET /me (MeResponseDTO). */
export interface MeuPerfil {
  id: number;
  email: string;
  nome: string;
  fotoUrl: string | null;
  telefone?: string | null;
  cpf?: string | null;
  /** Calculado pela API: nome, telefone, CPF e ao menos um endereço. Exigido para fazer pedido. */
  cadastroCompleto?: boolean;
  dataCadastro?: string | null;
}

/** PUT /me/perfil (UsuarioPerfilUpdateDTO). As mesmas regras são validadas na API. */
export interface PerfilUpdate {
  nome: string;
  cpf: string;
  telefone: string;
}

@Injectable({ providedIn: 'root' })
export class MeService {
  private readonly http = inject(HttpClient);
  readonly fotoUrl = signal<string | null>(null);
  /** Último GET /me lido (a área da conta mostra nome e e-mail a partir dele). */
  readonly perfilAtual = signal<MeuPerfil | null>(null);

  perfil(): Observable<MeuPerfil> {
    return this.http.get<MeuPerfil>(`${API_URL}/me`).pipe(
      tap((perfil) => {
        this.fotoUrl.set(perfil.fotoUrl);
        this.perfilAtual.set(perfil);
      })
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

  /** 200 sem corpo; a API recalcula cadastroCompleto, então quem chama relê GET /me. */
  atualizarPerfil(dados: PerfilUpdate): Observable<void> {
    return this.http.put<void>(`${API_URL}/me/perfil`, dados);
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
