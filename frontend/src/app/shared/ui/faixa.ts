import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, afterNextRender, inject, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Botao } from './botao';

/**
 * Faixa arrastável (DESIGN.md, seção 9.2). Rolagem horizontal nativa com scroll-snap:
 *  - touch: gesto nativo;
 *  - mouse: arrastar (só pointerType "mouse");
 *  - teclado: setas ←/→ com a faixa focada, ou os botões anterior/próximo.
 * Os itens vêm por projeção (cada filho direto é um "quadro").
 */
@Component({
  selector: 'gb-faixa',
  imports: [MatIconModule, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="controles">
      <span class="dica gb-rotulo" aria-hidden="true">Arraste <mat-icon>swap_horiz</mat-icon></span>
      <button gbBotao variante="texto" somenteIcone tamanho="p" type="button" [attr.aria-label]="'Anterior: ' + rotulo()" (click)="passo(-1)">
        <mat-icon>arrow_back</mat-icon>
      </button>
      <button gbBotao variante="texto" somenteIcone tamanho="p" type="button" [attr.aria-label]="'Próximo: ' + rotulo()" (click)="passo(1)">
        <mat-icon>arrow_forward</mat-icon>
      </button>
    </div>
    <div #trilho class="trilho" role="region" tabindex="0" [attr.aria-label]="rotulo()" [class.arrastando]="arrastando()"
         (keydown.arrowleft)="passo(-1); $event.preventDefault()" (keydown.arrowright)="passo(1); $event.preventDefault()"
         (pointerdown)="iniciar($event)" (pointermove)="mover($event)" (pointerup)="soltar($event)" (pointercancel)="soltar($event)">
      <ng-content />
    </div>
  `,
  styles: `
    /* min-width: 0 para não esticar o grid/flex de quem usa */
    :host { display: block; min-width: 0; }
    .controles { display: flex; align-items: center; justify-content: flex-end; gap: var(--gb-esp-2); margin-bottom: var(--gb-esp-4); padding-inline: var(--gb-margem); }
    .dica { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; color: var(--gb-cor-texto-2); }
    .dica .mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .trilho {
      display: flex; gap: var(--gb-calha); overflow-x: auto; overscroll-behavior-x: contain;
      scroll-snap-type: x proximity; scroll-padding-inline: var(--gb-margem); padding-inline: var(--gb-margem);
      scrollbar-width: none; cursor: grab; outline-offset: -2px;
    }
    .trilho::-webkit-scrollbar { display: none; }
    .trilho.arrastando { cursor: grabbing; scroll-snap-type: none; user-select: none; }
    .trilho > ::ng-deep * { flex: none; scroll-snap-align: start; }
    .trilho.arrastando ::ng-deep img { pointer-events: none; }
    @media (hover: none), (pointer: coarse) { .dica { display: none; } .trilho { cursor: auto; } }
    @media (prefers-reduced-motion: no-preference) { .trilho { scroll-behavior: smooth; } .trilho.arrastando { scroll-behavior: auto; } }
  `,
})
export class Faixa {
  readonly rotulo = input.required<string>();
  private readonly trilho = viewChild.required<ElementRef<HTMLElement>>('trilho');
  private readonly janela = inject(DOCUMENT).defaultView;
  protected readonly arrastando = signal(false);
  private inicioX = 0;
  private inicioScroll = 0;
  private moveu = false;

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      // Fase de captura: o clique que encerra um arraste não pode chegar ao routerLink do quadro.
      const el = this.trilho().nativeElement;
      const bloquear = (e: MouseEvent) => this.cliqueAposArrasto(e);
      el.addEventListener('click', bloquear, true);
      destroy.onDestroy(() => el.removeEventListener('click', bloquear, true));
    });
  }

  passo(direcao: 1 | -1): void {
    const el = this.trilho().nativeElement;
    const quadro = el.firstElementChild as HTMLElement | null;
    const largura = quadro ? quadro.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || '0') : el.clientWidth * 0.8;
    el.scrollBy({ left: direcao * largura });
  }

  iniciar(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = this.trilho().nativeElement;
    this.inicioX = e.clientX;
    this.inicioScroll = el.scrollLeft;
    this.moveu = false;
    this.arrastando.set(true);
    el.setPointerCapture(e.pointerId);
  }

  mover(e: PointerEvent): void {
    if (!this.arrastando()) return;
    const dx = e.clientX - this.inicioX;
    if (Math.abs(dx) > 4) this.moveu = true;
    this.trilho().nativeElement.scrollLeft = this.inicioScroll - dx;
  }

  soltar(e: PointerEvent): void {
    if (!this.arrastando()) return;
    this.arrastando.set(false);
    this.trilho().nativeElement.releasePointerCapture?.(e.pointerId);
    // devolve o encaixe para o quadro mais próximo
    this.janela?.requestAnimationFrame(() => this.trilho().nativeElement.scrollBy({ left: 0 }));
  }

  /** Arrastar não pode virar clique num link do quadro. */
  private cliqueAposArrasto(e: MouseEvent): void {
    if (this.moveu) {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.moveu = false;
    }
  }
}
