import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { Intro } from '../intro/intro';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { JogoCliente } from '../../models/cliente.model';
import { CatalogoService } from '../../services/catalogo.service';
import { ListaDesejosService } from '../../services/lista-desejos.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [Intro, FormsModule, CurrencyPipe, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatSelectModule, ImagemUrlPipe],
  template: `
    <app-intro />
    <section class="catalogo">
      <header class="hero">
        <div>
          <span class="eyebrow">Coleção Gambito</span>
          <h1>Escolha o tabuleiro que acompanha sua próxima partida.</h1>
        </div>
        <p>Conjuntos completos, materiais selecionados e peças pensadas para jogar com presença.</p>
      </header>

      <div class="filtros" role="search" aria-label="Pesquisar e filtrar conjuntos">
        <label class="busca">
          <mat-icon aria-hidden="true">search</mat-icon>
          <span class="sr-only">Pesquisar conjunto</span>
          <input type="search" [ngModel]="busca()" (ngModelChange)="busca.set($event)"
                 placeholder="Pesquisar por nome ou descrição">
        </label>
        <label>
          <span>Relógio</span>
          <select [ngModel]="filtroRelogio()" (ngModelChange)="filtroRelogio.set($event)">
            <option value="todos">Todos</option>
            <option value="com">Com relógio</option>
            <option value="sem">Sem relógio</option>
          </select>
        </label>
        <label>
          <span>Ordenar</span>
          <select [ngModel]="ordenacao()" (ngModelChange)="ordenacao.set($event)">
            <option value="nome">Nome</option>
            <option value="menor">Menor preço</option>
            <option value="maior">Maior preço</option>
          </select>
        </label>
      </div>

      @if (carregando()) {
        <div class="estado" role="status">
          <mat-spinner diameter="38" />
          <span>Carregando conjuntos...</span>
        </div>
      } @else if (erro()) {
        <div class="estado erro" role="alert">
          <mat-icon>cloud_off</mat-icon>
          <strong>Não foi possível carregar o catálogo.</strong>
          <button mat-stroked-button type="button" (click)="carregar()">Tentar novamente</button>
        </div>
      } @else if (filtrados().length === 0) {
        <div class="estado">
          <mat-icon>search_off</mat-icon>
          <strong>Nenhum conjunto encontrado.</strong>
          <button mat-button type="button" (click)="limparFiltros()">Limpar filtros</button>
        </div>
      } @else {
        <div class="cabecalho-lista">
          <span>{{ filtrados().length }} {{ filtrados().length === 1 ? 'conjunto' : 'conjuntos' }}</span>
        </div>
        <div class="grid">
          @for (jogo of filtrados(); track jogo.id) {
            <article class="card">
              <a class="imagem" [routerLink]="['/catalogo', jogo.id]"
                 [attr.aria-label]="'Ver detalhes de ' + jogo.nome">
                @if (jogo.imagemPrincipalUrl | imagemUrl; as imagem) {
                  <img [src]="imagem" [alt]="jogo.nome">
                } @else {
                  <div class="sem-imagem">
                    <mat-icon>chess</mat-icon>
                    <span>Imagem em breve</span>
                  </div>
                }
              </a>
              @if (auth.getToken()) {
                <button mat-icon-button type="button" class="desejo"
                        [attr.aria-label]="desejos().has(jogo.id) ? 'Remover da lista de desejos' : 'Adicionar à lista de desejos'"
                        [disabled]="alterandoDesejo() === jogo.id"
                        (click)="alternarDesejo(jogo)">
                  <mat-icon>{{ desejos().has(jogo.id) ? 'favorite' : 'favorite_border' }}</mat-icon>
                </button>
              }
              <div class="conteudo">
                <div>
                  <span class="categoria">{{ jogo.relogio ? 'Conjunto completo' : 'Conjunto de jogo' }}</span>
                  <h2>{{ jogo.nome }}</h2>
                </div>
                <p>{{ jogo.descricao }}</p>
                <div class="rodape">
                  <strong>{{ jogo.preco | currency:'BRL' }}</strong>
                  <a mat-stroked-button [routerLink]="['/catalogo', jogo.id]">
                    Ver conjunto <mat-icon>arrow_forward</mat-icon>
                  </a>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .catalogo { max-width: 1380px; margin: 0 auto; padding: 56px 40px 72px; }
    .hero { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(240px, .6fr); gap: 48px; align-items: end; margin-bottom: 36px; }
    .eyebrow { color: var(--gb-brass); font-size: 11px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
    h1 { max-width: 780px; margin: 10px 0 0; font-family: var(--gb-serif); font-size: clamp(38px, 5vw, 64px); line-height: .98; font-weight: 500; }
    .hero p { margin: 0; color: var(--gb-ink-2); line-height: 1.7; }
    .filtros { display: grid; grid-template-columns: minmax(280px, 1fr) 180px 180px; gap: 12px; padding: 14px; border: 1px solid var(--gb-line); background: var(--gb-surface); }
    .busca { height: 48px; display: flex; align-items: center; gap: 10px; border-right: 1px solid var(--gb-line); padding-right: 12px; }
    .busca mat-icon { color: var(--gb-muted); }
    .busca input { width: 100%; height: 100%; border: 0; outline: 0; background: transparent; color: var(--gb-ink); font: inherit; }
    .filtros label { display: grid; gap: 4px; color: var(--gb-muted); font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .filtros select { min-height: 36px; border: 0; border-bottom: 1px solid var(--gb-line); background: var(--gb-surface); color: var(--gb-ink); font: inherit; outline: none; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
    .cabecalho-lista { margin: 26px 0 12px; color: var(--gb-muted); font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
    .card { border: 1px solid var(--gb-line); background: var(--gb-surface); overflow: hidden; }
    .imagem { display: block; aspect-ratio: 4 / 3; overflow: hidden; background: var(--gb-surface-high); }
    .card { position: relative; }
    .desejo { position: absolute; right: 12px; top: 12px; z-index: 2; background: var(--gb-surface-high); color: var(--gb-brass); }
    .imagem img { width: 100%; height: 100%; object-fit: cover; transition: transform .25s ease; }
    .card:hover .imagem img { transform: scale(1.025); }
    .sem-imagem { height: 100%; display: grid; place-content: center; justify-items: center; gap: 8px; color: var(--gb-muted); }
    .sem-imagem mat-icon { width: 44px; height: 44px; font-size: 44px; color: var(--gb-brass); }
    .conteudo { display: grid; gap: 12px; padding: 20px; }
    .categoria { color: var(--gb-brass); font-size: 10px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
    h2 { margin: 6px 0 0; font-family: var(--gb-serif); font-size: 25px; font-weight: 500; }
    .conteudo p { height: 44px; margin: 0; color: var(--gb-ink-2); font-size: 13px; line-height: 1.6; overflow: hidden; }
    .rodape { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 12px; border-top: 1px solid var(--gb-line); }
    .rodape strong { font-family: var(--gb-serif); font-size: 21px; }
    .rodape a mat-icon { width: 18px; height: 18px; font-size: 18px; }
    .estado { min-height: 260px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: var(--gb-muted); text-align: center; }
    .estado mat-icon { font-size: 40px; width: 40px; height: 40px; color: var(--gb-brass); }
    .erro mat-icon { color: var(--gb-danger); }
    @media (max-width: 980px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 700px) { .catalogo { padding: 36px 16px 48px; } .hero { grid-template-columns: 1fr; gap: 18px; } .filtros { grid-template-columns: 1fr; } .busca { border-right: 0; border-bottom: 1px solid var(--gb-line); } .grid { grid-template-columns: 1fr; } }
  `,
})
export class Catalogo {
  private readonly service = inject(CatalogoService);
  private readonly listaDesejos = inject(ListaDesejosService);
  protected readonly auth = inject(AuthService);
  readonly busca = signal('');
  readonly filtroRelogio = signal<'todos' | 'com' | 'sem'>('todos');
  readonly ordenacao = signal<'nome' | 'menor' | 'maior'>('nome');
  readonly jogos = signal<JogoCliente[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<HttpErrorResponse | null>(null);
  readonly desejos = signal<Set<number>>(new Set());
  readonly alterandoDesejo = signal<number | null>(null);

  readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    const itens = this.jogos().filter((jogo) => {
      const texto = `${jogo.nome} ${jogo.descricao}`.toLowerCase();
      const relogioOk = this.filtroRelogio() === 'todos'
        || (this.filtroRelogio() === 'com' ? !!jogo.relogio : !jogo.relogio);
      return (!termo || texto.includes(termo)) && relogioOk;
    });
    return [...itens].sort((a, b) => {
      if (this.ordenacao() === 'menor') return a.preco - b.preco;
      if (this.ordenacao() === 'maior') return b.preco - a.preco;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
  });

  constructor() {
    this.carregar();
    if (this.auth.getToken()) {
      this.listaDesejos.findMinhaLista().subscribe({
        next: (lista) => this.desejos.set(new Set(lista.jogos.map((jogo) => jogo.id))),
      });
    }
  }

  alternarDesejo(jogo: JogoCliente): void {
    const presente = this.desejos().has(jogo.id);
    this.alterandoDesejo.set(jogo.id);
    const operacao = presente
      ? this.listaDesejos.remover(jogo.id)
      : this.listaDesejos.adicionar(jogo.id);
    operacao.subscribe({
      next: () => {
        this.desejos.update((atuais) => {
          const atualizado = new Set(atuais);
          if (presente) atualizado.delete(jogo.id);
          else atualizado.add(jogo.id);
          return atualizado;
        });
        this.alterandoDesejo.set(null);
      },
      error: () => this.alterandoDesejo.set(null),
    });
  }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.service.findTodos().subscribe({
      next: (jogos) => {
        this.jogos.set(jogos);
        this.carregando.set(false);
      },
      error: (erro: HttpErrorResponse) => {
        this.erro.set(erro);
        this.carregando.set(false);
      },
    });
  }

  limparFiltros(): void {
    this.busca.set('');
    this.filtroRelogio.set('todos');
    this.ordenacao.set('nome');
  }
}
