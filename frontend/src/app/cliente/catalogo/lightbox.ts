import { CdkTrapFocus } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, model, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { Botao } from '../../shared/ui';

/**
 * Foto ampliada: Esc fecha, setas trocam, o foco fica preso no diálogo e volta para quem abriu
 * (o pai devolve o foco ao receber "fechar"). Trava a rolagem da página enquanto aberto.
 */
@Component({
  selector: 'app-lightbox',
  imports: [CdkTrapFocus, MatIconModule, ImagemUrlPipe, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'teclado($event)' },
  template: `
    <div class="fundo" (click)="fechar.emit()" aria-hidden="true"></div>
    <div class="dialogo" role="dialog" aria-modal="true" [attr.aria-label]="titulo() + ' · foto ' + (indice() + 1) + ' de ' + fotos().length"
         cdkTrapFocus [cdkTrapFocusAutoCapture]="true">
      <button gbBotao variante="secundario" somenteIcone type="button" class="fechar" aria-label="Fechar foto ampliada" (click)="fechar.emit()"><mat-icon>close</mat-icon></button>
      <figure>
        @if (fotos()[indice()] | imagemUrl; as url) { <img [src]="url" [alt]="titulo() + ', foto ' + (indice() + 1)"> }
        <figcaption aria-live="polite">{{ indice() + 1 }} / {{ fotos().length }}</figcaption>
      </figure>
      @if (fotos().length > 1) {
        <button gbBotao variante="secundario" somenteIcone type="button" class="nav anterior" aria-label="Foto anterior" (click)="mover(-1)"><mat-icon>chevron_left</mat-icon></button>
        <button gbBotao variante="secundario" somenteIcone type="button" class="nav proxima" aria-label="Próxima foto" (click)="mover(1)"><mat-icon>chevron_right</mat-icon></button>
      }
    </div>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; }
    .fundo { position: absolute; inset: 0; background: color-mix(in srgb, var(--gb-cor-fundo-profundo) 94%, transparent); animation: aparecer var(--gb-dur-2) var(--gb-curva-suave); }
    .dialogo { position: relative; width: min(92vw, 1100px); height: min(90vh, 1100px); display: grid; place-items: center; }
    figure { margin: 0; display: grid; gap: var(--gb-esp-3); justify-items: center; max-height: 100%; }
    img { max-width: 92vw; max-height: calc(90vh - 3rem); object-fit: contain; border-radius: var(--gb-raio-2);
      animation: aparecer var(--gb-dur-2) var(--gb-curva-suave); }
    figcaption { color: var(--gb-cor-texto); font-size: var(--gb-fs-pequeno); letter-spacing: .1em; }
    /* gbBotao secundário; aqui só posição e um véu atrás, para ler sobre qualquer foto */
    button { position: absolute; background: var(--gb-cor-veu); }
    .fechar { top: 0; right: 0; }
    .anterior { left: 0; top: 50%; translate: 0 -50%; }
    .proxima { right: 0; top: 50%; translate: 0 -50%; }
    @keyframes aparecer { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .fundo, img { animation: none; } }
  `,
})
export class Lightbox {
  readonly fotos = input.required<string[]>();
  readonly titulo = input('');
  readonly indice = model(0);
  readonly fechar = output<void>();

  constructor() {
    const raiz = inject(DOCUMENT).documentElement;
    raiz.classList.add('gb-sem-rolagem');
    inject(DestroyRef).onDestroy(() => raiz.classList.remove('gb-sem-rolagem'));
  }

  mover(passo: number): void {
    const n = this.fotos().length;
    if (n) this.indice.set((this.indice() + passo + n) % n);
  }

  teclado(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') { evento.preventDefault(); this.fechar.emit(); }
    else if (evento.key === 'ArrowRight') { evento.preventDefault(); this.mover(1); }
    else if (evento.key === 'ArrowLeft') { evento.preventDefault(); this.mover(-1); }
  }
}
