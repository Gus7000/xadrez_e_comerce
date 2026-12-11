import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, numberAttribute, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { JogoCliente } from '../../models/cliente.model';
import { Logo } from '../logo/logo';
import { Botao } from './botao';
import { Estrelas } from './estrelas';
import { Preco } from './preco';
import { avisoEstoque } from './estoque';
import { Revelar } from './revelar';
import { Tag } from './tag';

/** Rótulo do relógio a partir do que a API devolve (sem regra nova). */
export function rotuloRelogio(jogo: Partial<Pick<JogoCliente, 'relogio'>>): string {
  if (!jogo.relogio) return 'Sem relógio';
  if (jogo.relogio.relogioDigital) return 'Relógio digital';
  if (jogo.relogio.relogioAnalogico) return 'Relógio analógico';
  return 'Com relógio';
}

/**
 * Card de produto (DESIGN.md, seção 7). Fotos sempre do backend (imagemPrincipalUrl e galeria);
 * no hover com mouse, cruza para a segunda foto, se houver.
 */
/** O que o card precisa: o catálogo manda o conjunto inteiro, a lista de desejos só o resumo. */
export type JogoCard = Pick<JogoCliente, 'id' | 'nome' | 'preco' | 'imagemPrincipalUrl'> &
  Partial<Pick<JogoCliente, 'tabuleiro' | 'relogio' | 'galeria' | 'estoqueDisponivel' | 'mediaAvaliacoes' | 'totalAvaliacoes'>>;

@Component({
  selector: 'gb-card-produto',
  imports: [RouterLink, MatIconModule, ImagemUrlPipe, Logo, Botao, Estrelas, Preco, Revelar, Tag],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card">
      <figure class="foto" gbRevelar="mascara" [atraso]="atraso()" [style.view-transition-name]="'gb-produto-' + jogo().id">
        @if (jogo().imagemPrincipalUrl | imagemUrl; as principal) {
          <img class="img-1" [src]="principal" [alt]="jogo().nome" loading="lazy" decoding="async">
          @if (segundaFoto() | imagemUrl; as segunda) {
            <img class="img-2" [src]="segunda" alt="" aria-hidden="true" loading="lazy" decoding="async">
          }
        } @else {
          <div class="sem-foto">
            <app-logo variant="icone" aria-hidden="true" />
            <span>Foto em breve</span>
          </div>
        }
      </figure>
      <div class="info">
        @if (rotulo(); as r) { <p class="rotulo">{{ r }}</p> }
        <h3 class="nome"><a [routerLink]="['/catalogo', jogo().id]">{{ jogo().nome }}</a></h3>
        <!-- Só com avaliações: estrelas + "(12)". Sem avaliações não mostra nada. -->
        @if (jogo().totalAvaliacoes; as total) {
          <p class="avaliacoes">
            <gb-estrelas [valor]="jogo().mediaAvaliacoes" tamanho="p" />
            <span aria-hidden="true">({{ total }})</span>
            <span class="gb-sr-only">{{ total }} {{ total === 1 ? 'avaliação' : 'avaliações' }}</span>
          </p>
        }
        <div class="linha-preco">
          <gb-preco [valor]="jogo().preco" />
          @if (estoque(); as e) { <gb-tag [variante]="e.esgotado ? 'neutra' : 'acento'">{{ e.texto }}</gb-tag> }
        </div>
      </div>
      <button gbBotao variante="texto" somenteIcone type="button" class="favorito"
              [attr.aria-pressed]="favorito()" [carregando]="alterandoFavorito()"
              [attr.aria-label]="(favorito() ? 'Remover dos favoritos: ' : 'Salvar nos favoritos: ') + jogo().nome"
              (click)="alternarFavorito.emit(jogo())">
        <mat-icon>{{ favorito() ? 'favorite' : 'favorite_border' }}</mat-icon>
      </button>
    </article>
  `,
  styles: `
    :host { display: block; }
    .linha-preco { display: flex; align-items: center; gap: var(--gb-esp-3); flex-wrap: wrap; }
    .card { position: relative; display: grid; gap: var(--gb-esp-4); }
    .foto { position: relative; margin: 0; aspect-ratio: 4 / 5; overflow: hidden; border-radius: var(--gb-raio-2); background: var(--gb-cor-superficie-2); }
    .foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .img-2 { opacity: 0; transition: opacity var(--gb-dur-3) var(--gb-curva-suave); }
    .sem-foto { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: var(--gb-esp-3); color: var(--gb-cor-texto-3); font-size: var(--gb-fs-pequeno); }
    .sem-foto app-logo { font-size: 72px; color: var(--gb-cor-acento); opacity: .4; }
    .info { display: grid; gap: var(--gb-esp-2); }
    .avaliacoes { margin: 0; display: flex; align-items: center; gap: var(--gb-esp-1); color: var(--gb-cor-texto-3); font-size: var(--gb-fs-pequeno); }
    .rotulo { margin: 0; color: var(--gb-cor-acento); font: 600 var(--gb-fs-rotulo) / 1.2 var(--gb-fonte-sans); letter-spacing: var(--gb-ls-rotulo); text-transform: uppercase; }
    .nome { margin: 0; font: 400 var(--gb-fs-h3) / 1.25 var(--gb-fonte-serifa); }
    .nome a { color: var(--gb-cor-texto); text-decoration: none; background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size var(--gb-dur-3) var(--gb-curva-saida); }
    /* o card inteiro é clicável pelo link do nome */
    .nome a::after { content: ''; position: absolute; inset: 0; z-index: 1; }
    .nome a:focus-visible { outline: none; }
    .card:has(.nome a:focus-visible) .foto { outline: 2px solid var(--gb-cor-acento); outline-offset: 3px; }
    .favorito { position: absolute; top: var(--gb-esp-2); right: var(--gb-esp-2); z-index: 2; background: var(--gb-cor-veu); border-radius: var(--gb-raio-cheio); color: var(--gb-cor-texto); }
    .favorito[aria-pressed='true'] { color: var(--gb-cor-acento); }
    @media (hover: hover) and (pointer: fine) {
      .foto img { transition: transform var(--gb-dur-4) var(--gb-curva-saida), opacity var(--gb-dur-3) var(--gb-curva-suave); }
      .card:hover .foto img { transform: scale(1.04); }
      .card:hover .img-2 { opacity: 1; }
      .card:hover .nome a { background-size: 100% 1px; }
    }
  `,
})
export class CardProduto {
  readonly jogo = input.required<JogoCard>();
  readonly favorito = input(false, { transform: booleanAttribute });
  readonly alterandoFavorito = input(false, { transform: booleanAttribute });
  /** Cascata da revelação (ms). */
  readonly atraso = input(0, { transform: numberAttribute });
  readonly alternarFavorito = output<JogoCard>();

  /** Material · relógio. A lista de desejos não traz tabuleiro/relógio: aí o rótulo some. */
  protected readonly estoque = computed(() => avisoEstoque(this.jogo().estoqueDisponivel));
  protected readonly rotulo = computed(() => {
    const jogo = this.jogo();
    return jogo.tabuleiro ? `${jogo.tabuleiro.material.nome} · ${rotuloRelogio(jogo)}` : null;
  });
  /** Primeira foto da galeria diferente da principal (para o hover). */
  protected readonly segundaFoto = computed(() => {
    const jogo = this.jogo();
    return jogo.galeria?.find((g) => g.url !== jogo.imagemPrincipalUrl)?.url ?? null;
  });
}
