import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Logo } from '../shared/logo/logo';
import { Botao, TituloSecao } from '../shared/ui';

/** 404 temática da loja: uma casa vazia no tabuleiro. */
@Component({
  selector: 'app-nao-encontrado',
  imports: [RouterLink, Logo, Botao, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="nao-encontrado gb-conteudo">
      <div class="tabuleiro" aria-hidden="true">
        @for (casa of casas; track $index) { <span [class.escura]="casa"></span> }
        <app-logo variant="icone" class="peao" />
      </div>
      <div class="texto">
        <gb-titulo-secao nivel="h1" tamanho="h1" rotulo="Erro 404">Esta casa está <em>vazia</em>.</gb-titulo-secao>
        <p class="gb-lead">A página <code>{{ caminho }}</code> não existe ou mudou de lugar.</p>
        <div class="acoes">
          <a gbBotao routerLink="/catalogo">Voltar à coleção</a>
          <a gbBotao variante="secundario" routerLink="/conta/pedidos">Meus pedidos</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .nao-encontrado { min-height: calc(100svh - var(--gb-topo)); display: grid; grid-template-columns: minmax(0, 21.25rem) minmax(0, 1fr);
      align-items: center; gap: var(--gb-esp-9); padding-block: var(--gb-esp-8); }
    .tabuleiro { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); aspect-ratio: 1; border: 1px solid var(--gb-cor-linha); }
    .tabuleiro span.escura { background: var(--gb-cor-superficie-2); }
    .peao { position: absolute; left: 62.5%; top: 37.5%; width: 25%; height: 25%; display: grid; place-items: center;
      font-size: 56px; color: var(--gb-cor-acento); opacity: .35; transform: translate(-50%, -50%); }
    .texto { display: grid; gap: var(--gb-esp-5); }
    .gb-lead { margin: 0; }
    code { color: var(--gb-cor-texto); word-break: break-all; }
    .acoes { display: flex; flex-wrap: wrap; gap: var(--gb-esp-3); }
    @media (max-width: 767px) { .nao-encontrado { grid-template-columns: 1fr; gap: var(--gb-esp-6); } .tabuleiro { max-width: 220px; } }
  `,
})
export class NaoEncontrado {
  /** Casas de um recorte 4×4 do tabuleiro; a peça falta numa casa clara. */
  protected readonly casas = Array.from({ length: 16 }, (_, i) => (Math.floor(i / 4) + i) % 2 === 1);
  protected readonly caminho = inject(Router).url;
}
