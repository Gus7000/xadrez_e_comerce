import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Estado vazio ou de erro de carregamento (DESIGN.md, seção 10).
 * A ação (um gbBotao) vem por projeção.
 */
@Component({
  selector: 'gb-estado',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.role]': "tipo() === 'erro' ? 'alert' : null", '[class.gb-estado-erro]': "tipo() === 'erro'" },
  template: `
    <mat-icon aria-hidden="true">{{ icone() }}</mat-icon>
    <p class="titulo">{{ titulo() }}</p>
    @if (texto()) { <p class="texto">{{ texto() }}</p> }
    <div class="acoes"><ng-content /></div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--gb-esp-3); min-height: 280px; padding: var(--gb-esp-7) var(--gb-esp-5); text-align: center; }
    .mat-icon { width: 40px; height: 40px; font-size: 40px; color: var(--gb-cor-acento); }
    :host(.gb-estado-erro) .mat-icon { color: var(--gb-cor-erro); }
    .titulo { margin: 0; font: 400 var(--gb-fs-h4) / 1.3 var(--gb-fonte-serifa); color: var(--gb-cor-texto); }
    .texto { margin: 0; max-width: 46ch; color: var(--gb-cor-texto-2); font-size: var(--gb-fs-pequeno); }
    .acoes { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--gb-esp-3); margin-top: var(--gb-esp-2); }
    .acoes:empty { display: none; }
  `,
})
export class Estado {
  readonly tipo = input<'vazio' | 'erro'>('vazio');
  readonly titulo = input.required<string>();
  readonly texto = input<string | null>(null);
  readonly icone = input('search_off');
}
