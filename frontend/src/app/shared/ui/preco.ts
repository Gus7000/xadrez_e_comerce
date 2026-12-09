import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Preço (DESIGN.md, seção 7). Só exibe o valor que a API devolveu; nunca calcula. */
@Component({
  selector: 'gb-preco',
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.gb-preco-g]': "tamanho() === 'g'" },
  template: `{{ valor() | currency: 'BRL' }}`,
  styles: `
    :host { font: 600 1.125rem / 1.2 var(--gb-fonte-sans); font-variant-numeric: lining-nums tabular-nums; color: var(--gb-cor-texto); white-space: nowrap; }
    :host(.gb-preco-g) { font-size: 1.75rem; }
  `,
})
export class Preco {
  readonly valor = input.required<number>();
  readonly tamanho = input<'m' | 'g'>('m');
}
