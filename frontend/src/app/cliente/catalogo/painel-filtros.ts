import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { FACETAS, Faceta, Filtros, Opcao, TITULO_FACETA } from './filtros';

/**
 * Grupos de filtro do catálogo (sidebar no desktop, drawer no mobile). Só emite a mudança:
 * quem leva para a URL é o catálogo. Faceta com uma opção só não aparece (não filtraria nada).
 */
@Component({
  selector: 'app-painel-filtros',
  imports: [MatCheckboxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="grupo">
      <legend class="gb-rotulo">Preço (R$)</legend>
      <div class="preco">
        <label class="gb-campo-linha">
          <span class="gb-sr-only">Preço mínimo em reais</span>
          <span aria-hidden="true" class="prefixo">de</span>
          <input type="number" inputmode="numeric" min="0" step="1" [placeholder]="faixa()?.min ?? ''" [value]="filtros().min ?? ''"
                 (change)="alterarPreco('min', $any($event.target).value)">
        </label>
        <label class="gb-campo-linha">
          <span class="gb-sr-only">Preço máximo em reais</span>
          <span aria-hidden="true" class="prefixo">até</span>
          <input type="number" inputmode="numeric" min="0" step="1" [placeholder]="faixa()?.max ?? ''" [value]="filtros().max ?? ''"
                 (change)="alterarPreco('max', $any($event.target).value)">
        </label>
      </div>
    </fieldset>

    @for (faceta of facetasVisiveis(); track faceta) {
      <fieldset class="grupo">
        <legend class="gb-rotulo">{{ titulos[faceta] }}</legend>
        @for (opcao of opcoes()[faceta]; track opcao.valor) {
          <mat-checkbox [checked]="marcado(faceta, opcao)" [disabled]="!opcao.contagem && !marcado(faceta, opcao)"
                        (change)="alternar(faceta, opcao.valor, $event.checked)">
            {{ opcao.rotulo }} <span class="contagem">({{ opcao.contagem }})</span>
          </mat-checkbox>
        }
      </fieldset>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--gb-esp-5); }
    .grupo { margin: 0; padding: 0 0 var(--gb-esp-5); border: 0; border-bottom: 1px solid var(--gb-cor-linha); display: grid; gap: var(--gb-esp-1); }
    :host > .grupo:last-child { border-bottom: 0; }
    legend { padding: 0; margin-bottom: var(--gb-esp-2); }
    mat-checkbox { margin-left: -10px; }
    .contagem { color: var(--gb-cor-texto-3); font-variant-numeric: tabular-nums; }
    .preco { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gb-esp-3); }
    .prefixo { color: var(--gb-cor-texto-3); font-size: var(--gb-fs-pequeno); }
    input { min-width: 0; width: 100%; }
  `,
})
export class PainelFiltros {
  readonly filtros = input.required<Filtros>();
  readonly opcoes = input.required<Record<Faceta, Opcao[]>>();
  readonly faixa = input<{ min: number; max: number } | null>(null);
  readonly alterar = output<Partial<Filtros>>();

  protected readonly titulos = TITULO_FACETA;
  protected readonly facetasVisiveis = computed(() =>
    FACETAS.filter((f) => this.opcoes()[f].length > 1 || this.filtros()[f].length > 0));

  protected marcado(faceta: Faceta, opcao: Opcao): boolean {
    const chave = opcao.valor.toLocaleLowerCase('pt-BR');
    return (this.filtros()[faceta] as string[]).some((v) => v.toLocaleLowerCase('pt-BR') === chave);
  }

  protected alternar(faceta: Faceta, valor: string, marcar: boolean): void {
    const atuais = this.filtros()[faceta] as string[];
    const chave = valor.toLocaleLowerCase('pt-BR');
    const novos = marcar ? [...atuais, valor] : atuais.filter((v) => v.toLocaleLowerCase('pt-BR') !== chave);
    this.alterar.emit({ [faceta]: novos } as Partial<Filtros>);
  }

  protected alterarPreco(campo: 'min' | 'max', valor: string): void {
    const n = valor === '' ? null : Number(valor);
    this.alterar.emit({ [campo]: n !== null && Number.isFinite(n) && n >= 0 ? n : null });
  }
}
