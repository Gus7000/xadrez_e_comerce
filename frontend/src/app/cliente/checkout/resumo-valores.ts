import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Preco } from '../../shared/ui';

export interface Valores { subtotal: number; desconto: number; frete: number; taxas: number; valorTotal: number }

/** Subtotal, desconto, frete, taxas e total exatamente como a API devolveu. Não soma nada. */
@Component({
  selector: 'app-resumo-valores',
  imports: [Preco],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dl>
      <div><dt>Subtotal</dt><dd><gb-preco [valor]="valores().subtotal" /></dd></div>
      @if (valores().desconto) { <div class="desconto"><dt>Desconto</dt><dd>− <gb-preco [valor]="valores().desconto" /></dd></div> }
      <div><dt>Frete</dt><dd>@if (valores().frete) { <gb-preco [valor]="valores().frete" /> } @else { Grátis }</dd></div>
      <div><dt>Taxas</dt><dd><gb-preco [valor]="valores().taxas" /></dd></div>
      <div class="total"><dt>Total</dt><dd><gb-preco [valor]="valores().valorTotal" tamanho="g" /></dd></div>
    </dl>
  `,
  styles: `
    dl { margin: 0; display: grid; gap: var(--gb-esp-2); }
    div { display: flex; justify-content: space-between; align-items: baseline; gap: var(--gb-esp-3); }
    dt { color: var(--gb-cor-texto-2); }
    dd { margin: 0; font-variant-numeric: tabular-nums; }
    .desconto dd { color: var(--gb-cor-acento); }
    .total { margin-top: var(--gb-esp-2); padding-top: var(--gb-esp-3); border-top: 1px solid var(--gb-cor-linha); }
    .total dt { color: var(--gb-cor-texto); font-weight: 600; }
  `,
})
export class ResumoValores {
  readonly valores = input.required<Valores>();
}
