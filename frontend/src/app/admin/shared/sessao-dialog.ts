import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { FotoPerfil } from './foto-perfil';
import { KEYCLOAK_CONFIG } from '../../core/keycloak.config';

// Sessão do painel: login e logout pelo Keycloak.
@Component({
  selector: 'app-sessao-dialog',
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatFormFieldModule, MatIconModule, FotoPerfil],
  template: `
    <h2 mat-dialog-title class="gb-serif">Sessão administrativa</h2>
    <mat-dialog-content>
      @if (auth.sessao(); as s) {
        <p class="origem">
          <mat-icon inline>{{ auth.viaKeycloak() ? 'verified_user' : 'vpn_key' }}</mat-icon>
          {{ auth.viaKeycloak() ? 'Conectado pelo Keycloak (token renovado automaticamente).' : 'Sessão não iniciada.' }}
        </p>
        <div class="info">
          <div><span class="gb-caps">Usuário</span><br>{{ s.usuario }}</div>
          <div><span class="gb-caps">Roles</span><br>{{ s.roles.join(', ') || '—' }}</div>
          <div>
            <span class="gb-caps">Expira</span><br>
            {{ s.expiraEm ? (s.expiraEm | date: 'dd/MM HH:mm:ss') : '—' }}
            @if (s.expirado) { <span class="gb-chip gb-chip-danger">expirado</span> }
          </div>
        </div>
        @if (!auth.isAdmin()) {
          <p class="aviso"><mat-icon inline>warning</mat-icon> Este usuário não tem a role ADMIN: as rotas /admin/* vão responder 403.</p>
        }
      } @else {
        <p class="gb-muted">Você não está conectado.</p>
      }

      @if (!auth.viaKeycloak() && auth.keycloakDisponivel()) {
        <button mat-flat-button type="button" class="entrar" (click)="entrar()">
          <mat-icon>login</mat-icon> Entrar com Keycloak
        </button>
      } @else if (!auth.viaKeycloak()) {
        <p class="aviso"><mat-icon inline>cloud_off</mat-icon> Keycloak não respondeu em {{ keycloakUrl }}.</p>
      }
      @if (auth.sessao()) { <app-foto-perfil /> }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (auth.sessao()) {
        <button mat-button type="button" (click)="sair()"><mat-icon>logout</mat-icon> Sair</button>
      }
      <button mat-button type="button" mat-dialog-close>Fechar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .origem { display: flex; align-items: center; gap: 6px; color: var(--gb-ink-2); }
    .origem mat-icon { color: var(--gb-brass); }
    .campo { width: 100%; margin-top: 12px; }
    textarea { font-family: ui-monospace, monospace; font-size: .75rem; word-break: break-all; }
    .info { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 12px; font-size: .875rem; }
    .aviso { color: var(--gb-danger); display: flex; align-items: center; gap: 6px; }
    .entrar { margin: 8px 0 16px; }
    details { margin-top: 8px; }
    summary { cursor: pointer; }
  `,
})
export class SessaoDialog {
  protected readonly auth = inject(AuthService);
  private readonly ref = inject(MatDialogRef<SessaoDialog>);
  private readonly router = inject(Router);
  protected readonly keycloakUrl = KEYCLOAK_CONFIG.url;

  entrar(): void {
    this.auth.login(this.router.url);
  }

  sair(): void {
    this.ref.close(false);
    this.auth.logout();
  }
}
