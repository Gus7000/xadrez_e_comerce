import { ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { PAWN_MEIA_LARGURA, pawnSvgPath } from '../../shared/logo/pawn-profile';

const ESCALA = 100;

/**
 * Letreiro "GAMB♟TO / STORE" da intro. O peão ocupa o slot do "I": na cena 3D o slot fica
 * vazio (o peão renderizado pousa nele) e, no fim, o SVG aparece no lugar (crossfade).
 */
@Component({
  selector: 'app-intro-marca',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="marca" role="img" aria-label="Gambito Store">
      <span class="linha" aria-hidden="true">
        <span class="letras esq">GAMB</span><span class="slot-i" [style.aspect-ratio]="razao">
          <svg [attr.viewBox]="viewBox" [class.visivel]="peao()" aria-hidden="true" focusable="false">
            <path [attr.d]="path" />
          </svg>
        </span><span class="letras dir">TO</span>
      </span>
      <span class="store" aria-hidden="true">STORE</span>
    </span>
  `,
  styles: `
    :host { display: block; color: var(--gb-brass, #e7c365); }
    .marca { display: inline-flex; flex-direction: column; align-items: center; }
    .linha { font-family: var(--gb-serif); font-weight: 500; font-size: clamp(56px, 11vw, 168px); line-height: 1; letter-spacing: .05em; white-space: nowrap; }
    .letras { display: inline-block; }
    /* Altura do slot = 1,1 × altura das maiúsculas (--cap é medida na fonte carregada; 0,65em é
       o valor da EB Garamond, usado até a medição). Bloco inline vazio: a base fica na linha de base. */
    .slot-i { --slot-h: calc(var(--cap, .65) * 1.1em); display: inline-block; vertical-align: baseline; position: relative; height: var(--slot-h); margin: 0 .07em 0 .02em; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: currentColor; opacity: 0; transition: opacity .4s ease; }
    svg.visivel { opacity: 1; }
    .store { margin-top: .9em; font-family: var(--gb-sans); font-size: clamp(11px, 1.3vw, 17px); font-weight: 600; letter-spacing: .62em; padding-left: .62em; color: var(--gb-on-walnut-muted, #b9ad94); }
  `,
})
export class IntroMarca {
  /** Mostra o peão em SVG no slot do "I". */
  readonly peao = input(true);

  protected readonly path = pawnSvgPath(ESCALA);
  protected readonly viewBox = `0 0 ${+(2 * PAWN_MEIA_LARGURA * ESCALA).toFixed(2)} ${ESCALA}`;
  protected readonly razao = +(2 * PAWN_MEIA_LARGURA).toFixed(4);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const doc = inject(DOCUMENT);
    afterNextRender(() => {
      const linha = host.querySelector<HTMLElement>('.linha');
      if (!linha || !doc.fonts) return;
      const estilo = getComputedStyle(linha);
      const fonte = `${estilo.fontWeight} 100px ${estilo.fontFamily}`;
      void doc.fonts.load(fonte, 'GAMBTO').then(() => {
        const cap = medirAlturaMaiusculas(doc, fonte);
        if (cap) host.style.setProperty('--cap', String(cap));
      });
    });
  }
}

/** Altura das maiúsculas (em em) medida no glifo "H" da fonte já carregada. */
function medirAlturaMaiusculas(doc: Document, fonte: string): number | null {
  const ctx = doc.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  ctx.font = fonte;
  const m = ctx.measureText('H');
  const cap = m.actualBoundingBoxAscent / 100;
  // Fora de uma faixa plausível (fonte de fallback estranha, API ausente): fica no padrão do CSS.
  return cap > 0.5 && cap < 0.85 ? +cap.toFixed(4) : null;
}
