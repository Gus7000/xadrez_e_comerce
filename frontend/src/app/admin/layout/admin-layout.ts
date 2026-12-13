import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter, map } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { MeService } from '../../services/me.service';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { Logo } from '../../shared/logo/logo';
import { abrirSessaoERecarregar } from '../shared/estado-vazio';
import { BotaoAcessibilidade } from '../../shared/acessibilidade/botao-acessibilidade';

interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: string;
}

// Casca da área administrativa: sidebar "walnut" em altura total + topbar com breadcrumb.
// Segue as telas *_admin do protótipo Stitch.
@Component({
  selector: 'app-admin-layout',
  imports: [Logo, BotaoAcessibilidade, RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatIconModule, MatButtonModule, MatTooltipModule, ImagemUrlPipe],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css',
})
export class AdminLayout {
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthService);
  protected readonly me = inject(MeService);

  readonly menu: ItemMenu[] = [
    { rota: '/admin/dashboard', rotulo: 'Dashboard', icone: 'space_dashboard' },
    { rota: '/admin/conjuntos', rotulo: 'Conjuntos', icone: 'inventory_2' },
    { rota: '/admin/componentes', rotulo: 'Componentes', icone: 'extension' },
    { rota: '/admin/pedidos', rotulo: 'Pedidos', icone: 'receipt_long' },
    { rota: '/admin/cupons', rotulo: 'Cupons', icone: 'sell' },
    { rota: '/admin/avaliacoes', rotulo: 'Avaliações', icone: 'star_rate' },
    { rota: '/admin/usuarios', rotulo: 'Usuários', icone: 'group' },
    { rota: '/admin/auxiliares', rotulo: 'Cadastros auxiliares', icone: 'category' },
  ];

  constructor() {
    this.me.carregar();
  }

  // Em telas estreitas a sidebar vira gaveta (modo "over")
  readonly compacto = toSignal(
    inject(BreakpointObserver).observe('(max-width: 960px)').pipe(map((r) => r.matches)),
    { initialValue: false }
  );
  readonly menuAberto = signal(false);

  readonly breadcrumb = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.montarBreadcrumb(this.router.routerState.snapshot.root))
    ),
    { initialValue: this.montarBreadcrumb(this.router.routerState.snapshot.root) }
  );

  readonly iniciais = computed(() => (this.auth.sessao()?.usuario ?? '?').slice(0, 1).toUpperCase());

  abrirSessao(): void {
    abrirSessaoERecarregar(this.dialog);
  }

  sair(): void {
    this.auth.logout();
  }

  navegou(): void {
    if (this.compacto()) {
      this.menuAberto.set(false);
    }
  }

  private montarBreadcrumb(rota: ActivatedRouteSnapshot | null): string[] {
    const trilha: string[] = [];
    while (rota) {
      const rotulo = rota.data?.['breadcrumb'];
      if (rotulo && trilha.at(-1) !== rotulo) {
        trilha.push(rotulo);
      }
      rota = rota.firstChild;
    }
    return trilha;
  }
}
