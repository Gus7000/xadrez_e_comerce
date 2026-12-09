import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Bloco de carregamento (DESIGN.md, seção 10). Decorativo: o anúncio fica com quem usa (role="status"). */
@Component({
  selector: 'gb-esqueleto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.aspect-ratio]': 'proporcao()', '[style.height]': 'altura()', '[style.width]': 'largura()' },
  template: ``,
  styles: `
    :host {
      display: block; min-height: 1em; border-radius: var(--gb-raio-1);
      background: linear-gradient(100deg, var(--gb-cor-superficie-2) 40%, var(--gb-cor-superficie) 50%, var(--gb-cor-superficie-2) 60%) 0 0 / 300% 100%;
      animation: gb-brilho 1.8s ease-in-out infinite;
    }
    @keyframes gb-brilho { from { background-position: 100% 0; } to { background-position: 0 0; } }
    @media (prefers-reduced-motion: reduce) { :host { animation: none; background: var(--gb-cor-superficie-2); } }
  `,
})
export class Esqueleto {
  readonly proporcao = input<string | null>(null);
  readonly altura = input<string | null>(null);
  readonly largura = input<string | null>('100%');
}
