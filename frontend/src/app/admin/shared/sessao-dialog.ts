import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { lerJwt } from '../../core/jwt';
import { AuthService } from '../../services/auth.service';

// Sessão do painel: login/logout pelo Keycloak e, como plano B, colar um access_token manualmente.
@Component({
  selector: 'app-sessao-dialog',
  imports: [FormsModule, DatePipe, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatIconModule],
  template: `
    <h2 mat-dialog-title class="gb-serif">Sessão administrativa</h2>
    <mat-dialog-content>
      @if (auth.sessao(); as s) {
        <p class="origem">
          <mat-icon inline>{{ auth.viaKeycloak() ? 'verified_user' : 'vpn_key' }}</mat-icon>
          {{ auth.viaKeycloak() ? 'Conectado pelo Keycloak (token renovado automaticamente).' : 'Usando token colado manualmente.' }}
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

      @if (!auth.viaKeycloak()) {
        @if (auth.keycloakDisponivel()) {
          <button mat-flat-button type="button" class="entrar" (click)="entrar()">
            <mat-icon>login</mat-icon> Entrar com Keycloak
          </button>
        } @else {
          <p class="aviso"><mat-icon inline>cloud_off</mat-icon> Keycloak não respondeu em http://localhost:8180. Use o token manual abaixo.</p>
        }

        <details [open]="!auth.keycloakDisponivel()">
          <summary class="gb-caps">Alternativa: colar um access token</summary>
          <mat-form-field appearance="outline" class="campo">
            <mat-label>Access token (JWT)</mat-label>
            <textarea matInput rows="4" [(ngModel)]="token" placeholder="eyJhbGciOi..."></textarea>
          </mat-form-field>
          @if (token.trim() && !info()) {
            <p class="aviso"><mat-icon inline>error</mat-icon> Isso não parece um JWT válido.</p>
          }
          <button mat-stroked-button type="button" (click)="usar()" [disabled]="!token.trim()">Usar token</button>
        </details>
      }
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
    textarea { font-family: ui-monospace, monospace; font-size: 12px; word-break: break-all; }
    .info { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 12px; font-size: 14px; }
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

  token = '';

  info() {
    return lerJwt(this.token.trim());
  }

  entrar(): void {
    this.auth.login(this.router.url);
  }

  usar(): void {
    this.auth.setToken(this.token);
    this.ref.close(true);
  }

  sair(): void {
    this.ref.close(false);
    this.auth.logout();
  }
}
