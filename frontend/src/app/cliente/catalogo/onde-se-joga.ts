import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Faixa, Revelar, TituloSecao } from '../../shared/ui';
import { AMBIENTES, srcDe, srcsetDe } from './editorial';

/** Faixa arrastável "Onde se joga" (DESIGN.md 9.2 e 12): fotos editoriais com legenda e crédito. */
@Component({
  selector: 'app-onde-se-joga',
  imports: [Faixa, Revelar, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="onde" aria-labelledby="titulo-onde">
      <div class="gb-conteudo">
        <gb-titulo-secao gbRevelar id="titulo-onde" nivel="h2" tamanho="h2" rotulo="Fora da loja">
          Onde se <em>joga</em>.
        </gb-titulo-secao>
      </div>
      <gb-faixa rotulo="Fotos de lugares onde se joga xadrez">
        @for (a of ambientes; track a.arquivo) {
          <figure class="quadro">
            <div class="moldura">
              <img class="gb-foto-editorial" [src]="src(a)" [srcset]="srcset(a)" sizes="(max-width: 600px) 70vw, 26rem"
                   [alt]="a.alt" loading="lazy" decoding="async" draggable="false" width="540" height="675">
            </div>
            <figcaption>
              <span class="legenda">{{ a.legenda }}</span>
              <span class="credito">{{ a.credito }}</span>
            </figcaption>
          </figure>
        }
      </gb-faixa>
    </section>
  `,
  styles: `
    .onde { display: grid; gap: var(--gb-esp-6); padding-block: var(--gb-secao-y); }
    .quadro { margin: 0; width: min(70vw, 26rem); display: grid; gap: var(--gb-esp-3); }
    .moldura { aspect-ratio: 4 / 5; overflow: hidden; border-radius: var(--gb-raio-2); }
    figcaption { display: grid; gap: var(--gb-esp-1); }
    .legenda { font: 400 var(--gb-fs-h3) / 1.2 var(--gb-fonte-serifa); color: var(--gb-cor-texto); }
    .credito { font-size: var(--gb-fs-pequeno); color: var(--gb-cor-texto-3); }
  `,
})
export class OndeSeJoga {
  protected readonly ambientes = AMBIENTES;
  protected readonly src = srcDe;
  protected readonly srcset = srcsetDe;
}
