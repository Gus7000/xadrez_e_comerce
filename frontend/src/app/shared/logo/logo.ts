import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PAWN_MEIA_LARGURA, pawnSvgPath } from './pawn-profile';

export type VarianteLogo = 'completa' | 'compacta' | 'icone';

const ESCALA = 100;
const PATH = pawnSvgPath(ESCALA);
/** Proporção largura/altura do peão. */
const RAZAO_PEAO = +(2 * PAWN_MEIA_LARGURA).toFixed(4);
const VIEWBOX = `0 0 ${+(2 * PAWN_MEIA_LARGURA * ESCALA).toFixed(2)} ${ESCALA}`;

/**
 * Logomarca GAMB♟TO: o "I" é o peão (mesmo perfil do peão 3D da intro), em currentColor e
 * escalando com o font-size de quem usa.
 *
 *   completa: GAMB♟TO + linha de baixo ("STORE" ou o `subtitulo`)
 *   compacta: só GAMB♟TO (mostra o `subtitulo` se for informado)
 *   icone:    só o peão
 */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'img',
    'aria-label': 'Gambito Store',
    '[class]': '"logo-" + variant()',
    '[style.--razao]': 'razao',
  },
  template: `
    @if (variant() === 'icone') {
      <svg class="peao" [attr.viewBox]="viewBox" aria-hidden="true" focusable="false"><path [attr.d]="path" /></svg>
    } @else {
      <span class="nome" aria-hidden="true">GAMB<svg class="peao" [attr.viewBox]="viewBox" aria-hidden="true" focusable="false"><path [attr.d]="path" /></svg>TO</span>
      @if (linhaDeBaixo(); as texto) {
        <span class="sub" aria-hidden="true">{{ texto }}</span>
      }
    }
  `,
  styles: `
    :host { display: inline-flex; flex-direction: column; align-items: center; line-height: 1; color: inherit; }
    .nome { font-family: var(--gb-serif); font-weight: 500; letter-spacing: .05em; white-space: nowrap; }
    /* Peão com 1,1 × a altura das maiúsculas da EB Garamond (0,65em), apoiado na linha de base. */
    .peao { display: inline-block; height: .715em; width: calc(.715em * var(--razao)); vertical-align: baseline; fill: currentColor; margin: 0 .07em 0 .02em; }
    :host(.logo-icone) .peao { height: 1em; width: calc(1em * var(--razao)); margin: 0; vertical-align: middle; }
    .sub { margin-top: .5em; font-family: var(--gb-sans); font-size: max(var(--logo-sub-tamanho, .3em), 8px); font-weight: 600; letter-spacing: var(--logo-sub-espaco, .5em); padding-left: var(--logo-sub-espaco, .5em); text-transform: uppercase; white-space: nowrap; opacity: .78; }
  `,
})
export class Logo {
  readonly variant = input<VarianteLogo>('completa');
  readonly subtitulo = input<string | null>(null);

  protected readonly path = PATH;
  protected readonly viewBox = VIEWBOX;
  protected readonly razao = RAZAO_PEAO;

  protected readonly linhaDeBaixo = computed(() => {
    const sub = this.subtitulo();
    if (sub) return sub;
    return this.variant() === 'completa' ? 'Store' : null;
  });
}
