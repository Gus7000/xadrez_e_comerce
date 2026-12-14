import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Título de seção/página do padrão (DESIGN.md, seção 10): rótulo em caixa alta, número
 * editorial opcional ("II / III") e o título (h1, h2 ou h3) projetado.
 *
 *   <gb-titulo-secao rotulo="A coleção" nivel="h2">Peças com <em>presença</em>.</gb-titulo-secao>
 */
@Component({
  selector: 'gb-titulo-secao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"gb-titulo-" + tamanho()', '[class.gb-titulo-centro]': 'centralizado()' },
  template: `
    @if (rotulo() || numero()) {
      <p class="sobre">
        @if (numero()) { <span class="numero">{{ numero() }}</span> }
        @if (rotulo()) { <span>{{ rotulo() }}</span> }
      </p>
    }
    @switch (nivel()) {
      @case ('h1') { <h1 class="titulo"><ng-container *ngTemplateOutlet="conteudo" /></h1> }
      @case ('h3') { <h3 class="titulo"><ng-container *ngTemplateOutlet="conteudo" /></h3> }
      @default { <h2 class="titulo"><ng-container *ngTemplateOutlet="conteudo" /></h2> }
    }
    <ng-template #conteudo><ng-content /></ng-template>
  `,
  imports: [NgTemplateOutlet],
  styles: `
    :host { display: block; --_fs: var(--gb-fs-h2); --_lh: 1.15; }
    :host(.gb-titulo-display) { --_fs: var(--gb-fs-display); --_lh: 1; }
    :host(.gb-titulo-h1) { --_fs: var(--gb-fs-h1); --_lh: 1.05; }
    :host(.gb-titulo-h3) { --_fs: var(--gb-fs-h3); --_lh: 1.25; }
    :host(.gb-titulo-centro) { text-align: center; }
    .sobre {
      display: flex; gap: var(--gb-esp-3); margin: 0 0 var(--gb-esp-4); color: var(--gb-cor-acento);
      font: 600 var(--gb-fs-rotulo) / 1.2 var(--gb-fonte-sans); letter-spacing: var(--gb-ls-rotulo); text-transform: uppercase;
    }
    :host(.gb-titulo-centro) .sobre { justify-content: center; }
    .numero { font-family: var(--gb-fonte-serifa); font-size: .875rem; letter-spacing: .12em; font-weight: 500; }
    .titulo { margin: 0; font: 400 var(--_fs) / var(--_lh) var(--gb-fonte-serifa); letter-spacing: -.005em; color: var(--gb-cor-texto); text-wrap: balance; }
    .titulo ::ng-deep em { font-style: italic; color: var(--gb-cor-acento); }
  `,
})
export class TituloSecao {
  readonly rotulo = input<string | null>(null);
  readonly numero = input<string | null>(null);
  /** Nível semântico. */
  readonly nivel = input<'h1' | 'h2' | 'h3'>('h2');
  /** Tamanho visual (independe do nível). */
  readonly tamanho = input<'display' | 'h1' | 'h2' | 'h3'>('h2');
  readonly centralizado = input(false);
}
