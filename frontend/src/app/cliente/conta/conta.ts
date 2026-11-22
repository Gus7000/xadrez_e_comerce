import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { MeService } from '../../services/me.service';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

@Component({
  selector: 'app-conta',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatButtonModule, MatIconModule, ImagemUrlPipe],
  template: `
    <section class="conta">
      <aside>
        <div class="identidade">
          <span class="avatar">
            @if (me.fotoUrl() | imagemUrl; as foto) { <img [src]="foto" alt="Foto de perfil"> }
            @else { <mat-icon>person</mat-icon> }
          </span>
          <div>
            <strong>{{ perfil()?.nome || sessao?.usuario || 'Minha conta' }}</strong>
            <small>{{ perfil()?.email || '' }}</small>
          </div>
        </div>
        <nav aria-label="Área da conta">
          <a routerLink="/conta" routerLinkActive="ativa" [routerLinkActiveOptions]="{ exact: true }"><mat-icon>person</mat-icon> Minha conta</a>
          <a routerLink="/conta/enderecos" routerLinkActive="ativa"><mat-icon>location_on</mat-icon> Endereços</a>
          <a routerLink="/conta/pedidos" routerLinkActive="ativa"><mat-icon>receipt_long</mat-icon> Pedidos</a>
          <a routerLink="/conta/desejos" routerLinkActive="ativa"><mat-icon>favorite</mat-icon> Lista de desejos</a>
          @if (auth.isAdmin()) {
            <a routerLink="/admin" class="admin"><mat-icon>admin_panel_settings</mat-icon> Painel administrativo</a>
          }
        </nav>
        <button mat-button type="button" (click)="sair()"><mat-icon>logout</mat-icon> Sair</button>
      </aside>
      <main>
        <router-outlet />
      </main>
    </section>
  `,
  styles: `
    .conta { width: 100%; min-height: calc(100vh - 76px); margin: 0; display: grid; grid-template-columns: 264px minmax(0, 1fr); background: var(--gb-paper); }
    aside { padding: 32px 24px; border-right: 1px solid rgba(245,240,230,.12); background: var(--gb-walnut); color: var(--gb-on-walnut); }
    .identidade { display: flex; align-items: center; gap: 12px; padding-bottom: 24px; border-bottom: 1px solid rgba(245,240,230,.12); }
    .avatar { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 50%; background: rgba(201,167,77,.16); color: #e7c365; }
    .avatar img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
    .identidade strong, .identidade small { display: block; }
    .identidade small { color: var(--gb-on-walnut-muted); margin-top: 3px; }
    nav { display: grid; margin: 20px 0; }
    nav a { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 12px; color: var(--gb-on-walnut); text-decoration: none; border-left: 3px solid transparent; }
    nav a mat-icon { color: var(--gb-on-walnut-muted); }
    nav a.ativa { color: #e7c365; border-left-color: #c9a74d; background: var(--gb-walnut-hover); }
    nav a.ativa mat-icon { color: #e7c365; }
    aside > button { color: #f2a59c; }
    main { min-width: 0; }
    @media (max-width: 760px) { .conta { grid-template-columns: 1fr; } aside { border-right: 0; border-bottom: 1px solid var(--gb-line); } nav { grid-template-columns: repeat(2, 1fr); } }
  `,
})
export class Conta {
  protected readonly auth = inject(AuthService);
  protected readonly me = inject(MeService);
  readonly perfil = signal<{ id: number; email: string; nome: string; fotoUrl: string | null } | null>(null);

  get sessao() { return this.auth.sessao(); }

  constructor() {
    this.me.perfil().subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.me.fotoUrl.set(perfil.fotoUrl);
      },
    });
  }

  sair(): void {
    this.auth.logout();
  }
}
