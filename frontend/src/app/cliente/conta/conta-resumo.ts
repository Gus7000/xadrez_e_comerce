import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { MeService } from '../../services/me.service';
import { FotoPerfil } from '../../admin/shared/foto-perfil';

@Component({
  selector: 'app-conta-resumo',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, FotoPerfil],
  template: `
    <section class="resumo">
      <span class="eyebrow">Área do cliente</span>
      <h1>Minha conta</h1>
      <section class="painel">
        <app-foto-perfil />
      </section>
      <div class="atalhos">
        <a routerLink="/conta/enderecos"><mat-icon>location_on</mat-icon><span><strong>Endereços</strong><small>Gerenciar locais de entrega</small></span><mat-icon class="seta">arrow_forward</mat-icon></a>
        <a routerLink="/conta/pedidos"><mat-icon>receipt_long</mat-icon><span><strong>Pedidos</strong><small>Acompanhar suas compras</small></span><mat-icon class="seta">arrow_forward</mat-icon></a>
        <a routerLink="/conta/desejos"><mat-icon>favorite</mat-icon><span><strong>Lista de desejos</strong><small>Conjuntos que você salvou</small></span><mat-icon class="seta">arrow_forward</mat-icon></a>
      </div>
    </section>
  `,
  styles: `
    .resumo { padding: 48px; }
    .eyebrow { color: var(--gb-brass); font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
    h1 { margin: 6px 0 24px; font-family: var(--gb-serif); font-size: 42px; font-weight: 500; }
    .painel { padding: 24px; border: 1px solid var(--gb-line); background: var(--gb-surface); }
    .atalhos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 16px; }
    .atalhos a { min-height: 96px; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 14px; padding: 18px; border: 1px solid var(--gb-line); background: var(--gb-surface); color: var(--gb-ink); text-decoration: none; }
    .atalhos a > mat-icon:first-child { color: var(--gb-brass); }
    .atalhos span { display: grid; gap: 4px; }
    .atalhos small { color: var(--gb-muted); }
    .seta { color: var(--gb-muted); }
    @media (max-width: 980px) { .atalhos { grid-template-columns: 1fr; } }
    @media (max-width: 760px) { .resumo { padding: 32px 16px 48px; } }
  `,
})
export class ContaResumo {
  private readonly me = inject(MeService);

  constructor() {
    this.me.perfil().subscribe({
      next: (perfil) => this.me.fotoUrl.set(perfil.fotoUrl),
    });
  }
}
