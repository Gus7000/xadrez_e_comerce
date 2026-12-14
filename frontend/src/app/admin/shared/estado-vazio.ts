import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SessaoDialog } from './sessao-dialog';
import { API_URL } from '../../core/api';

// Estado exibido quando a lista está vazia ou a API recusou o acesso (401/403) / está fora do ar (0).
@Component({
  selector: 'app-estado-vazio',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="estado">
      <mat-icon class="icone">{{ status() === 401 || status() === 403 ? 'lock' : status() === 0 ? 'cloud_off' : icone() }}</mat-icon>
      @switch (status()) {
        @case (401) {
          <h3 class="gb-serif">Sessão necessária</h3>
          <p>Esta tela consome <code>{{ rota() }}</code>, que exige login com a role ADMIN.</p>
          <button mat-flat-button type="button" (click)="entrar()"><mat-icon>login</mat-icon> Entrar</button>
        }
        @case (403) {
          <h3 class="gb-serif">Acesso negado</h3>
          <p>O token atual não tem a role ADMIN para <code>{{ rota() }}</code>.</p>
          <button mat-stroked-button type="button" (click)="abrirSessao()"><mat-icon>manage_accounts</mat-icon> Ver sessão</button>
        }
        @case (0) {
          <h3 class="gb-serif">Backend indisponível</h3>
          <p>Não houve resposta de <code>{{ apiUrl }}</code>. Verifique se o Quarkus está rodando.</p>
        }
        @default {
          <h3 class="gb-serif">{{ titulo() }}</h3>
          <p>{{ texto() }}</p>
        }
      }
    </div>
  `,
  styles: `
    .estado { text-align: center; padding: 48px 24px; color: var(--gb-ink-2); }
    .icone { font-size: 40px; width: 40px; height: 40px; color: var(--gb-brass); }
    h3 { font-size: 1.375rem; font-weight: 500; margin: 12px 0 4px; color: var(--gb-ink); }
    p { margin: 0 0 16px; }
    code { background: var(--gb-surface-high); padding: 1px 6px; border-radius: 2px; }
  `,
})
export class EstadoVazio {
  private readonly dialog = inject(MatDialog);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly apiUrl = API_URL;

  readonly status = input<number | null>(null);
  readonly rota = input('');
  readonly icone = input('inventory_2');
  readonly titulo = input('Nada por aqui ainda');
  readonly texto = input('Nenhum registro encontrado.');

  // Com Keycloak no ar vai direto para a tela de login; senão exibe o estado da sessão.
  entrar(): void {
    if (this.auth.keycloakDisponivel()) {
      this.auth.login(this.router.url);
    } else {
      this.abrirSessao();
    }
  }

  abrirSessao(): void {
    abrirSessaoERecarregar(this.dialog);
  }
}

// Abre o diálogo de sessão e, se o token mudou, recarrega a tela para refazer as chamadas à API.
export function abrirSessaoERecarregar(dialog: MatDialog): void {
  dialog
    .open(SessaoDialog, { width: '640px' })
    .afterClosed()
    .subscribe((mudou) => {
      if (mudou) {
        window.location.reload();
      }
    });
}
