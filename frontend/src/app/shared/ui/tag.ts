import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Tag do padrão (DESIGN.md, seção 7): material, relógio, status. Sempre com texto. */
@Component({
  selector: 'gb-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.gb-tag-acento]': "variante() === 'acento'" },
  template: `<ng-content />`,
  styles: `
    :host {
      display: inline-flex; align-items: center; gap: 6px; min-height: 24px; padding: 2px 8px;
      box-sizing: border-box; border: 1px solid var(--gb-cor-linha-forte); border-radius: var(--gb-raio-1);
      color: var(--gb-cor-texto-2); font: 600 var(--gb-fs-rotulo) / 1.2 var(--gb-fonte-sans);
      letter-spacing: .12em; text-transform: uppercase; white-space: nowrap;
    }
    :host(.gb-tag-acento) { border-color: var(--gb-cor-acento); color: var(--gb-cor-acento); }
    :host ::ng-deep .mat-icon { width: 14px; height: 14px; font-size: 14px; }
  `,
})
export class Tag {
  readonly variante = input<'neutra' | 'acento'>('neutra');
}
