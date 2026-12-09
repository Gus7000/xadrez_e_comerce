import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Logo } from '../../shared/logo/logo';
import { Avatar, Botao } from '../../shared/ui';
import { SECOES } from './secoes';

/**
 * Menu da loja em tela cheia (< 1024px). Foco preso enquanto aberto (cdkTrapFocus), volta ao
 * botão que abriu ao fechar, Esc fecha. A entrada em cortina é aplicada pelo header.
 */
@Component({
  selector: 'gb-menu-mobile',
  imports: [A11yModule, RouterLink, RouterLinkActive, MatIconModule, Logo, Avatar, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menu', '(keydown.escape)': 'fechar.emit()',
  },
  template: `
  <div class="armadilha" cdkTrapFocus [cdkTrapFocusAutoCapture]="true">
<div class="menu-topo">
      <button gbBotao variante="texto" somenteIcone type="button" aria-label="Fechar menu" (click)="fechar.emit()">
        <mat-icon>close</mat-icon>
      </button>
      <a class="marca" routerLink="/catalogo"><app-logo aria-hidden="true" /><span class="gb-sr-only">Gambito Store, ir para a coleção</span></a>
      <span class="menu-espaco" aria-hidden="true"></span>
    </div>
    <div class="menu-corpo gb-conteudo">
      <form role="search" (submit)="buscar.emit({ evento: $event, termo: campoMenu.value })">
        <label class="gb-campo-linha">
          <mat-icon aria-hidden="true">search</mat-icon>
          <span class="gb-sr-only">Buscar na coleção</span>
          <input #campoMenu type="search" name="q" placeholder="Buscar na coleção" autocomplete="off">
        </label>
      </form>
      <nav aria-label="Seções da loja">
        <ul class="menu-secoes">
          @for (s of secoes; track s.rotulo; let i = $index) {
            <li [style.--i]="i">
              <a [routerLink]="s.link" [queryParams]="s.params" routerLinkActive="ativa" [routerLinkActiveOptions]="ativoExato"
                 ariaCurrentWhenActive="page"><span class="gb-numero">{{ ['I', 'II', 'III', 'IV'][i] }}</span><span class="nome">{{ s.rotulo }}<small>{{ s.descricao }}</small></span></a>
            </li>
          }
        </ul>
      </nav>
      <ul class="menu-conta" [style.--i]="4">
        <li><a routerLink="/carrinho"><mat-icon aria-hidden="true">shopping_bag</mat-icon>{{ rotuloCarrinho() }}</a></li>
        <li><a routerLink="/conta/desejos"><mat-icon aria-hidden="true">favorite_border</mat-icon>Favoritos</a></li>
        @if (logado()) {
          <li><a routerLink="/conta/pedidos"><mat-icon aria-hidden="true">receipt_long</mat-icon>Pedidos</a></li>
          <li><a routerLink="/conta"><gb-avatar [fotoUrl]="fotoUrl()" [tamanho]="24" />Minha conta</a></li>
        } @else {
          <li><button gbBotao variante="texto" type="button" (click)="entrar.emit()"><mat-icon>person_outline</mat-icon> Entrar</button></li>
        }
      </ul>
    </div>
    </div>
  `,
  styleUrl: './menu-mobile.css',
})
export class MenuMobile {
  readonly logado = input(false);
  readonly fotoUrl = input<string | null>(null);
  readonly rotuloCarrinho = input('Carrinho');
  readonly fechar = output<void>();
  readonly entrar = output<void>();
  readonly buscar = output<{ evento: Event; termo: string }>();

  protected readonly secoes = SECOES;
  protected readonly ativoExato = { paths: 'exact', queryParams: 'exact', matrixParams: 'ignored', fragment: 'ignored' } as const;
}
