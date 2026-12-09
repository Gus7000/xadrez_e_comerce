import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { MeService } from '../../services/me.service';
import { Avatar, Botao } from '../../shared/ui';

/** Casca da área do cliente: identidade (foto sempre redonda), navegação e sair. */
@Component({
  selector: 'app-conta',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatIconModule, Avatar, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="conta gb-conteudo">
      <aside>
        <div class="identidade">
          <gb-avatar [fotoUrl]="me.fotoUrl()" [tamanho]="56" />
          <div class="nomes">
            <strong>{{ me.perfilAtual()?.nome || auth.sessao()?.usuario || 'Minha conta' }}</strong>
            <small>{{ me.perfilAtual()?.email || '' }}</small>
          </div>
        </div>
        <nav aria-label="Área da conta">
          <a routerLink="/conta" routerLinkActive="ativa" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page"><mat-icon aria-hidden="true">person_outline</mat-icon>Meus dados</a>
          <a routerLink="/conta/pedidos" routerLinkActive="ativa" ariaCurrentWhenActive="page"><mat-icon aria-hidden="true">receipt_long</mat-icon>Pedidos</a>
          <a routerLink="/conta/enderecos" routerLinkActive="ativa" ariaCurrentWhenActive="page"><mat-icon aria-hidden="true">location_on</mat-icon>Endereços</a>
          <a routerLink="/conta/desejos" routerLinkActive="ativa" ariaCurrentWhenActive="page"><mat-icon aria-hidden="true">favorite_border</mat-icon>Favoritos</a>
          @if (auth.isAdmin()) {
            <a routerLink="/admin"><mat-icon aria-hidden="true">admin_panel_settings</mat-icon>Painel administrativo</a>
          }
        </nav>
        <button gbBotao variante="texto" tamanho="p" type="button" (click)="auth.logout()"><mat-icon>logout</mat-icon> Sair</button>
      </aside>
      <div class="pagina">
        <router-outlet />
      </div>
    </div>
  `,
  styles: `
    .conta { display: grid; grid-template-columns: 15.5rem minmax(0, 1fr); gap: var(--gb-esp-8); align-items: start; padding-block: var(--gb-esp-6) var(--gb-esp-8); }
    aside { position: sticky; top: calc(var(--gb-topo) + var(--gb-esp-5)); display: grid; gap: var(--gb-esp-5); justify-items: start; }
    .identidade { display: flex; align-items: center; gap: var(--gb-esp-3); min-width: 0; width: 100%; padding-bottom: var(--gb-esp-5); border-bottom: 1px solid var(--gb-cor-linha); }
    .nomes { min-width: 0; display: grid; gap: 2px; }
    .nomes strong { font: 400 var(--gb-fs-h4) / 1.2 var(--gb-fonte-serifa); overflow-wrap: anywhere; }
    .nomes small { color: var(--gb-cor-texto-3); font-size: var(--gb-fs-pequeno); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    nav { display: grid; width: 100%; }
    nav a { display: flex; align-items: center; gap: var(--gb-esp-3); min-height: 48px; padding-inline: var(--gb-esp-3); color: var(--gb-cor-texto-2);
      text-decoration: none; border-left: 2px solid transparent; }
    nav a .mat-icon { width: 20px; height: 20px; font-size: 20px; color: var(--gb-cor-texto-3); }
    nav a:hover { color: var(--gb-cor-texto); }
    nav a.ativa { color: var(--gb-cor-acento); border-left-color: var(--gb-cor-acento); background: var(--gb-cor-acento-08); }
    nav a.ativa .mat-icon { color: var(--gb-cor-acento); }
    .pagina { min-width: 0; }
    @media (max-width: 900px) {
      .conta { grid-template-columns: 1fr; gap: var(--gb-esp-5); }
      aside { position: static; }
      nav { display: flex; overflow-x: auto; border-bottom: 1px solid var(--gb-cor-linha); }
      nav a { flex: none; border-left: 0; border-bottom: 2px solid transparent; }
      nav a.ativa { border-bottom-color: var(--gb-cor-acento); background: none; }
    }
  `,
})
export class Conta {
  protected readonly auth = inject(AuthService);
  protected readonly me = inject(MeService);

  constructor() {
    this.me.perfil().subscribe();
  }
}
