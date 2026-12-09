import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TituloSecao } from '../../shared/ui';
import { CREDITOS_EDITORIAL, CREDITOS_PRODUTO, Credito } from './creditos.data';

/**
 * Créditos das imagens (rota pública /creditos, link no rodapé). Cumpre a atribuição das licenças
 * CC BY: autor, link do original, licença com link e o que foi alterado.
 */
@Component({
  selector: 'app-creditos',
  imports: [NgTemplateOutlet, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="creditos gb-conteudo">
      <header class="topo">
        <gb-titulo-secao nivel="h1" tamanho="h1" rotulo="Sobre a loja">Créditos das <em>imagens</em>.</gb-titulo-secao>
        <p class="gb-lead">
          As fotos da loja vêm do Wikimedia Commons, em domínio público ou sob licenças Creative Commons
          que permitem uso comercial. Agradecemos a cada autor.
        </p>
        <p class="nota">
          As fotos de produto são ilustrativas. Todas foram recortadas, redimensionadas e recomprimidas;
          as fotos de ambiente também recebem um leve filtro de cor. Outras alterações estão indicadas em cada item.
        </p>
      </header>

      <section aria-labelledby="t-produto">
        <h2 id="t-produto">Fotos de produto</h2>
        <ul class="lista">
          @for (c of produto; track c.original) { <ng-container *ngTemplateOutlet="linha; context: { $implicit: c }" /> }
        </ul>
      </section>

      <section aria-labelledby="t-editorial">
        <h2 id="t-editorial">Fotos de ambiente</h2>
        <ul class="lista">
          @for (c of editorial; track c.original) { <ng-container *ngTemplateOutlet="linha; context: { $implicit: c }" /> }
        </ul>
      </section>

      <ng-template #linha let-c>
        <li class="item">
          <p class="onde">{{ c.onde }}</p>
          <dl>
            <div><dt>Original</dt><dd><a [href]="c.origemUrl" target="_blank" rel="noopener">{{ c.original }}</a></dd></div>
            <div><dt>Autor</dt><dd>{{ c.autor }}</dd></div>
            <div>
              <dt>Licença</dt>
              <dd>
                @if (c.licencaUrl) { <a [href]="c.licencaUrl" target="_blank" rel="noopener license">{{ c.licenca }}</a> }
                @else { {{ c.licenca }} }
              </dd>
            </div>
            @if (c.alteracao) { <div><dt>Alteração</dt><dd>{{ c.alteracao }}</dd></div> }
          </dl>
        </li>
      </ng-template>
    </article>
  `,
  styles: `
    .creditos { display: grid; gap: var(--gb-esp-8); padding-block: var(--gb-esp-8) var(--gb-esp-6); }
    .topo { display: grid; gap: var(--gb-esp-4); max-width: 48rem; }
    .topo p { margin: 0; }
    .nota { color: var(--gb-cor-texto-2); }
    section { display: grid; gap: var(--gb-esp-4); }
    h2 { margin: 0; font: 400 var(--gb-fs-h2) / 1.1 var(--gb-fonte-serifa); }
    .lista { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
      gap: 0 var(--gb-calha); }
    .item { display: grid; align-content: start; gap: var(--gb-esp-2); padding-block: var(--gb-esp-4); border-top: 1px solid var(--gb-cor-linha); }
    .onde { margin: 0; font: 400 var(--gb-fs-h4) / 1.3 var(--gb-fonte-serifa); color: var(--gb-cor-texto); }
    dl { margin: 0; display: grid; gap: var(--gb-esp-1); font-size: var(--gb-fs-pequeno); }
    dl div { display: grid; grid-template-columns: 6.5rem minmax(0, 1fr); gap: var(--gb-esp-3); }
    dt { color: var(--gb-cor-texto-3); }
    dd { margin: 0; color: var(--gb-cor-texto-2); overflow-wrap: anywhere; }
    a { color: var(--gb-cor-texto); text-decoration: underline; text-decoration-color: var(--gb-cor-acento); text-underline-offset: 3px; }
    @media (hover: hover) and (pointer: fine) { a:hover { color: var(--gb-cor-acento); } }
    a:focus-visible { outline: 2px solid var(--gb-cor-acento); outline-offset: 2px; }
  `,
})
export class Creditos {
  protected readonly produto: readonly Credito[] = CREDITOS_PRODUTO;
  protected readonly editorial: readonly Credito[] = CREDITOS_EDITORIAL;
}
