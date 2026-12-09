import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Migalha {
  rotulo: string;
  /** Sem link = página atual (último item). */
  link?: string | unknown[];
}

/** Breadcrumbs das telas internas da loja (DESIGN.md). */
@Component({
  selector: 'gb-migalhas',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Você está aqui">
      <ol>
        @for (item of itens(); track $index; let ultimo = $last) {
          <li>
            @if (item.link && !ultimo) {
              <a [routerLink]="item.link">{{ item.rotulo }}</a>
            } @else {
              <span [attr.aria-current]="ultimo ? 'page' : null">{{ item.rotulo }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    :host { display: block; }
    ol { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gb-esp-2); margin: 0; padding: 0; list-style: none;
      font: 600 var(--gb-fs-rotulo) / 1.4 var(--gb-fonte-sans); letter-spacing: .12em; text-transform: uppercase; color: var(--gb-cor-texto-3); }
    li { display: inline-flex; align-items: center; gap: var(--gb-esp-2); min-width: 0; }
    li + li::before { content: '/'; color: var(--gb-cor-linha-forte); }
    a { color: var(--gb-cor-texto-2); text-decoration: none; padding-block: 12px; }
    a:hover { color: var(--gb-cor-acento); }
    a:focus-visible { outline: 2px solid var(--gb-cor-acento); outline-offset: 2px; }
    span[aria-current] { color: var(--gb-cor-texto); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 40ch; }
  `,
})
export class Migalhas {
  readonly itens = input.required<Migalha[]>();
}
