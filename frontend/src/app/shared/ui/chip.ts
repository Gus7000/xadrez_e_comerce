import { ChangeDetectionStrategy, Component, booleanAttribute, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Chip de filtro (DESIGN.md, seção 6).
 *  - modo "selecionavel": botão com aria-pressed (opções de filtro);
 *  - modo "removivel": filtro ativo com "×" (emite `remover`).
 */
@Component({
  selector: 'gb-chip',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (modo() === 'removivel') {
      <button type="button" class="chip removivel" (click)="remover.emit()"
              [attr.aria-label]="'Remover filtro: ' + rotulo()">
        <span>{{ rotulo() }}</span>
        <mat-icon aria-hidden="true">close</mat-icon>
      </button>
    } @else {
      <button type="button" class="chip" [attr.aria-pressed]="selecionado()" [disabled]="desabilitado()"
              (click)="alternar.emit(!selecionado())">
        @if (selecionado()) { <mat-icon aria-hidden="true">check</mat-icon> }
        <span>{{ rotulo() }}</span>
        @if (contagem() !== null) { <span class="contagem">{{ contagem() }}</span> }
      </button>
    }
  `,
  styles: `
    :host { display: inline-flex; }
    .chip {
      display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 14px;
      border: 1px solid var(--gb-cor-linha-forte); border-radius: var(--gb-raio-1);
      background: transparent; color: var(--gb-cor-texto); cursor: pointer;
      font: 500 var(--gb-fs-pequeno) / 1.2 var(--gb-fonte-sans);
      transition: background-color var(--gb-dur-2) var(--gb-curva-suave), border-color var(--gb-dur-2) var(--gb-curva-suave);
    }
    .chip[aria-pressed='true'] { border-color: var(--gb-cor-acento); background: var(--gb-cor-acento-12); }
    .chip:disabled { color: var(--gb-cor-texto-3); border-color: var(--gb-cor-linha); cursor: not-allowed; }
    .removivel { border-color: var(--gb-cor-acento); padding-right: 8px; }
    .chip .mat-icon { width: 16px; height: 16px; font-size: 16px; color: var(--gb-cor-acento); }
    .contagem { color: var(--gb-cor-texto-3); font-variant-numeric: tabular-nums; }
    .chip:focus-visible { outline: 2px solid var(--gb-cor-acento); outline-offset: 3px; }
    @media (hover: hover) and (pointer: fine) {
      .chip:not(:disabled):hover { border-color: var(--gb-cor-acento); }
    }
  `,
})
export class Chip {
  readonly rotulo = input.required<string>();
  readonly modo = input<'selecionavel' | 'removivel'>('selecionavel');
  readonly selecionado = input(false, { transform: booleanAttribute });
  readonly desabilitado = input(false, { transform: booleanAttribute });
  /** Quantos resultados a opção traz (opcional). */
  readonly contagem = input<number | null>(null);
  readonly alternar = output<boolean>();
  readonly remover = output<void>();
}
