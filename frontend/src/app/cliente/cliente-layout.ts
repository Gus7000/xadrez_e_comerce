import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../services/auth.service';
import { MeService } from '../services/me.service';
import { ImagemUrlPipe } from '../core/imagem-url.pipe';

@Component({
  selector: 'app-cliente-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatIconModule, MatTooltipModule, ImagemUrlPipe],
  template: `
    <header class="topo">
      <a class="marca" routerLink="/catalogo" aria-label="Ir para o catálogo">
        <span class="monograma">G</span>
        <span>
          <strong>Gambito</strong>
          <small>CHESS STORE</small>
        </span>
      </a>
      <nav aria-label="Navegação principal">
        <a routerLink="/catalogo" routerLinkActive="ativa" [routerLinkActiveOptions]="{ exact: true }">Catálogo</a>
      </nav>
      <button mat-icon-button type="button" class="conta"
              [matTooltip]="auth.getToken() ? 'Minha conta' : 'Entrar'"
              [attr.aria-label]="auth.getToken() ? 'Minha conta' : 'Entrar com Keycloak'"
              (click)="abrirConta()">
        @if (auth.getToken() && (me.fotoUrl() | imagemUrl); as foto) {
          <img [src]="foto" alt="Minha conta">
        } @else {
          <mat-icon>person</mat-icon>
        }
      </button>
    </header>
    <main>
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: block; min-height: 100%; background: var(--gb-paper); color: var(--gb-ink); }
    .topo { height: 76px; padding: 0 40px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; border-bottom: 1px solid rgba(245,240,230,.12); background: var(--gb-walnut); color: var(--gb-on-walnut); position: sticky; top: 0; z-index: 20; }
    .marca { display: flex; align-items: center; gap: 10px; color: var(--gb-on-walnut); text-decoration: none; width: fit-content; }
    .marca strong { display: block; font-family: var(--gb-serif); font-size: 24px; line-height: 1; color: #c9a74d; letter-spacing: .08em; }
    .marca small { display: block; margin-top: 4px; color: var(--gb-on-walnut-muted); font-size: 9px; letter-spacing: .22em; }
    .monograma { width: 40px; height: 40px; display: grid; place-items: center; border: 1px solid #c9a74d; border-radius: 50%; color: #c9a74d; font-family: var(--gb-serif); font-size: 24px; }
    nav { display: flex; align-items: center; }
    nav a { color: var(--gb-on-walnut-muted); text-decoration: none; font-size: 13px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; padding: 27px 8px 24px; border-bottom: 3px solid transparent; }
    nav a.ativa { color: #e7c365; border-bottom-color: #c9a74d; }
    /* Sem o padding de 8px do mat-icon-button a foto (ou o ícone) fica no centro do círculo. */
    .conta { justify-self: end; padding: 0; display: inline-grid; place-items: center; overflow: hidden; color: var(--gb-on-walnut); border: 1px solid rgba(245,240,230,.28); }
    .conta img { display: block; width: 34px; height: 34px; border-radius: 50%; object-fit: cover; }
    main { min-height: calc(100vh - 76px); }
    @media (max-width: 640px) { .topo { height: 68px; padding: 0 16px; } .marca small { display: none; } nav { display: none; } main { min-height: calc(100vh - 68px); } }
  `,
})
export class ClienteLayout {
  protected readonly auth = inject(AuthService);
  protected readonly me = inject(MeService);
  private readonly router = inject(Router);

  constructor() {
    if (this.auth.getToken()) this.me.carregar();
  }

  abrirConta(): void {
    if (this.auth.getToken()) {
      void this.router.navigateByUrl('/conta');
      return;
    }
    this.auth.login('/acesso');
  }
}

