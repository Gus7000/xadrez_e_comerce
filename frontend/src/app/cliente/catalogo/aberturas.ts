import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { JogoCliente } from '../../models/cliente.model';
import { Revelar, TituloSecao } from '../../shared/ui';
import { SECOES } from '../layout/secoes';
import { FOTOS_ABERTURAS, srcDe, srcsetDe } from './editorial';
import { relogioDe } from './filtros';

/**
 * "Três aberturas": Casa, Clube e Torneio, com a contagem real de conjuntos de cada uma
 * (pelo relógio que a API informa). Painéis que crescem no hover/foco, como os "I / III"
 * da referência, mas com o título na horizontal para ler sem girar a cabeça. Fundo: foto
 * editorial de public/editorial/ (créditos logo abaixo dos painéis e em docs/CREDITOS-IMAGENS.md).
 */
@Component({
  selector: 'app-aberturas',
  imports: [NgTemplateOutlet, RouterLink, MatIconModule, Revelar, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="gb-conteudo aberturas" aria-labelledby="titulo-aberturas">
      <gb-titulo-secao gbRevelar id="titulo-aberturas" nivel="h2" tamanho="h2" rotulo="Escolha pela partida">
        Três <em>aberturas</em>.
      </gb-titulo-secao>
      <div class="paineis">
        @for (a of paineis(); track a.rotulo; let i = $index) {
          @if (a.total) {
            <a class="painel" gbRevelar="mascara" [atraso]="i * 120" [routerLink]="a.link" [queryParams]="a.params" fragment="colecao">
              <ng-container *ngTemplateOutlet="conteudo; context: { $implicit: a, i }" />
            </a>
          } @else {
            <div class="painel vazio" gbRevelar="mascara" [atraso]="i * 120">
              <ng-container *ngTemplateOutlet="conteudo; context: { $implicit: a, i }" />
            </div>
          }
        }
      </div>
      <p class="creditos">
        Fotos:
        @for (a of paineis(); track a.rotulo; let ultimo = $last) {
          {{ a.rotulo }}, {{ fotos[a.rotulo].credito }}@if (!ultimo) {;}
        }
      </p>
      <ng-template #conteudo let-a let-i="i">
        <div class="fundo" aria-hidden="true">
          <img class="gb-foto-editorial" [src]="src(fotos[a.rotulo])" [srcset]="srcset(fotos[a.rotulo])"
               sizes="(max-width: 900px) 100vw, 40vw" alt="" loading="lazy" decoding="async" width="540" height="675">
        </div>
        <span class="gb-numero numeral" aria-hidden="true">{{ ['I', 'II', 'III'][i] }}</span>
        <div class="texto">
          <h3>{{ a.rotulo }}</h3>
          <p class="desc">{{ a.descricao }}</p>
          <p class="total">
            @if (a.total) { {{ a.total }} {{ a.total === 1 ? 'conjunto' : 'conjuntos' }} <mat-icon class="seta" aria-hidden="true">arrow_forward</mat-icon> }
            @else { Nenhum conjunto no momento }
          </p>
        </div>
      </ng-template>
    </section>
  `,
  styles: `
    .aberturas { display: grid; gap: var(--gb-esp-6); padding-block: var(--gb-secao-y) 0; }
    .creditos { margin: calc(var(--gb-esp-6) * -1 + var(--gb-esp-2)) 0 0; font-size: var(--gb-fs-pequeno); color: var(--gb-cor-texto-3); }
    .paineis { display: flex; gap: var(--gb-calha); min-height: 440px; }
    .painel {
      position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; justify-content: space-between;
      padding: var(--gb-esp-5); overflow: hidden; border: 1px solid var(--gb-cor-linha); border-radius: var(--gb-raio-2);
      color: var(--gb-cor-texto); text-decoration: none; background: var(--gb-cor-superficie);
      transition: flex-grow var(--gb-dur-4) var(--gb-curva-saida), border-color var(--gb-dur-2);
    }
    /* Foto do ambiente com véu escuro: o texto fica sobre a parte mais escura (contraste AA). */
    .fundo { position: absolute; inset: 0; pointer-events: none; }
    .fundo::after {
      content: ''; position: absolute; inset: 0;
      background: linear-gradient(to top, color-mix(in srgb, var(--gb-cor-fundo) 94%, transparent) 0%,
        color-mix(in srgb, var(--gb-cor-fundo) 72%, transparent) 45%, color-mix(in srgb, var(--gb-cor-fundo) 40%, transparent) 100%);
      transition: opacity var(--gb-dur-3) var(--gb-curva-suave);
    }
    .vazio .fundo img { filter: var(--gb-filtro-editorial) grayscale(1); opacity: .5; }
    .numeral { position: relative; font: 400 var(--gb-fs-h1) / 1 var(--gb-fonte-serifa); color: var(--gb-cor-acento); }
    .texto { position: relative; display: grid; gap: var(--gb-esp-1); }
    h3 { margin: 0; font: 400 var(--gb-fs-h2) / 1.05 var(--gb-fonte-serifa); }
    .desc { margin: 0; color: var(--gb-cor-texto-2); }
    .total { margin: var(--gb-esp-3) 0 0; display: inline-flex; align-items: center; gap: var(--gb-esp-2);
      font: 600 var(--gb-fs-rotulo) / 1.4 var(--gb-fonte-sans); letter-spacing: var(--gb-ls-rotulo); text-transform: uppercase; color: var(--gb-cor-acento); }
    .vazio .total { color: var(--gb-cor-texto-3); }
    .seta { width: 18px; height: 18px; font-size: 18px; transition: transform var(--gb-dur-2) var(--gb-curva-saida); }
    a.painel:focus-visible { outline: 2px solid var(--gb-cor-acento); outline-offset: 3px; }
    a.painel:focus-visible .fundo::after { opacity: .85; }
    a.painel:focus-visible { flex-grow: 1.6; border-color: var(--gb-cor-acento); }
    @media (hover: hover) and (pointer: fine) {
      a.painel:hover { flex-grow: 1.6; border-color: var(--gb-cor-acento); }
      a.painel:hover .fundo::after { opacity: .85; }
      a.painel:hover .seta { transform: translateX(4px); }
    }
    @media (max-width: 900px) {
      .paineis { flex-direction: column; min-height: 0; }
      .painel { min-height: 240px; gap: var(--gb-esp-6); }
    }
  `,
})
export class Aberturas {
  readonly jogos = input.required<JogoCliente[]>();

  protected readonly fotos = FOTOS_ABERTURAS;
  protected readonly src = srcDe;
  protected readonly srcset = srcsetDe;

  protected readonly paineis = computed(() =>
    SECOES.filter((s) => s.params).map((s) => ({
      ...s,
      total: this.jogos().filter((j) => {
        const r = relogioDe(j);
        return s.params!.relogio === r;
      }).length,
    })));
}
