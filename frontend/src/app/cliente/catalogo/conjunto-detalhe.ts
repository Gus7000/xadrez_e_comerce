import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { JogoCliente } from '../../models/cliente.model';
import { AuthService } from '../../services/auth.service';
import { CatalogoService } from '../../services/catalogo.service';
import { ListaDesejosService } from '../../services/lista-desejos.service';

@Component({
  selector: 'app-conjunto-detalhe',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, ImagemUrlPipe],
  template: `
    <section class="detalhe">
      @if (carregando()) {
        <div class="estado"><mat-spinner diameter="38" /><span>Carregando conjunto...</span></div>
      } @else if (erro()) {
        <div class="estado"><mat-icon>cloud_off</mat-icon><strong>Conjunto não encontrado.</strong><a mat-stroked-button routerLink="/catalogo">Voltar ao catálogo</a></div>
      } @else if (jogo(); as jogo) {
        <a class="voltar" routerLink="/catalogo"><mat-icon>arrow_back</mat-icon> Catálogo</a>
        <div class="conteudo">
          <div class="imagens">
            <nav class="abas-imagem" aria-label="Galeria por origem">
              <button type="button" [class.ativa]="abaImagem() === 'principal'" (click)="selecionarAba('principal')">Principal</button>
              <button type="button" [class.ativa]="abaImagem() === 'tabuleiro'" (click)="selecionarAba('tabuleiro')">Tabuleiro</button>
              <button type="button" [class.ativa]="abaImagem() === 'kit-peca'" (click)="selecionarAba('kit-peca')">Kit de peças</button>
              @if (jogo.relogio) { <button type="button" [class.ativa]="abaImagem() === 'relogio'" (click)="selecionarAba('relogio')">Relógio</button> }
            </nav>
            @if (abaImagem() === 'principal') {
              @if (jogo.imagemPrincipalUrl | imagemUrl; as principal) {
                <img class="principal" [src]="principal" [alt]="jogo.nome">
              } @else {
                <div class="sem-imagem"><mat-icon>chess</mat-icon><span>Imagem principal em breve</span></div>
              }
            } @else if (imagensDaAba().length) {
              <div class="galeria-principal">
                @for (imagem of imagensDaAba(); track imagem.id) {
                  @if (imagem.url | imagemUrl; as url) {
                    <button type="button" [class.ativa]="imagemAtiva()?.id === imagem.id" (click)="imagemAtiva.set(imagem)"
                            [attr.aria-label]="'Mostrar imagem ' + ($index + 1)">
                      <img [src]="url" [alt]="jogo.nome + ' - foto ' + ($index + 1)">
                    </button>
                  }
                }
              </div>
              @if (imagemAtiva()?.url | imagemUrl; as ativa) {
                <img class="principal" [src]="ativa" [alt]="jogo.nome">
              }
            } @else {
              <div class="sem-imagem"><mat-icon>photo_library</mat-icon><span>Nenhuma imagem nesta categoria</span></div>
            }
          </div>
          <article class="info">
            <span class="categoria">{{ jogo.relogio ? 'Conjunto completo' : 'Conjunto de jogo' }}</span>
            <h1>{{ jogo.nome }}</h1>
            <div class="preco-destaque">
              <span>Valor do conjunto</span>
              <strong class="preco">{{ jogo.preco | currency:'BRL' }}</strong>
            </div>
            <p>{{ jogo.descricao }}</p>
            <dl>
              <div><dt>Tabuleiro</dt><dd>{{ jogo.tabuleiro.tamanho }} · {{ jogo.tabuleiro.material.nome }}</dd></div>
              <div><dt>Kit de peças</dt><dd>{{ jogo.kitPeca.itens.length }} tipos configurados · {{ jogo.kitPeca.fabricante.nome }}</dd></div>
              @if (jogo.relogio) { <div><dt>Relógio</dt><dd>{{ jogo.relogio.modelo }} · {{ jogo.relogio.dimensoes }}</dd></div> }
            </dl>
            <div class="acoes">
              @if (auth.getToken()) {
                <button mat-stroked-button type="button" [disabled]="alterandoDesejo()" (click)="alternarDesejo(jogo)">
                  <mat-icon>{{ desejo() ? 'favorite' : 'favorite_border' }}</mat-icon>
                  {{ desejo() ? 'Na lista de desejos' : 'Adicionar aos desejos' }}
                </button>
              }
              <button mat-flat-button type="button" class="comprar" (click)="entrarParaComprar()">Comprar</button>
            </div>
          </article>
        </div>
      }
    </section>
  `,
  styles: `
    .detalhe { max-width: 1260px; margin: 0 auto; padding: 32px 40px 72px; }
    .voltar { display: inline-flex; align-items: center; gap: 6px; color: var(--gb-ink-2); text-decoration: none; margin-bottom: 24px; }
    .conteudo { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(320px, .85fr); gap: 48px; align-items: start; }
    .imagens { min-width: 0; }
    .principal, .sem-imagem { width: 100%; aspect-ratio: 1 / 1; display: grid; object-fit: contain; background: var(--gb-surface-high); }
    .sem-imagem { place-content: center; justify-items: center; color: var(--gb-muted); }
    .sem-imagem mat-icon { width: 64px; height: 64px; font-size: 64px; color: var(--gb-brass); }
    .galeria { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 8px; }
    .galeria img { width: 100%; aspect-ratio: 1; object-fit: cover; }
    .abas-imagem { display: flex; gap: 4px; margin-bottom: 10px; border-bottom: 1px solid var(--gb-line); overflow-x: auto; }
    .abas-imagem button { min-height: 42px; padding: 0 12px; border: 0; border-bottom: 3px solid transparent; background: transparent; color: var(--gb-ink-2); font: inherit; cursor: pointer; white-space: nowrap; }
    .abas-imagem button.ativa { color: var(--gb-brass); border-bottom-color: var(--gb-brass); font-weight: 700; }
    .galeria-principal { display: grid; grid-template-columns: repeat(5, minmax(0, 72px)); gap: 8px; margin: 10px 0; }
    .galeria-principal button { padding: 0; border: 2px solid transparent; background: transparent; cursor: pointer; }
    .galeria-principal button.ativa { border-color: var(--gb-brass); }
    .galeria-principal img { width: 72px; height: 72px; object-fit: cover; display: block; }
    .categoria { color: var(--gb-brass); font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
    h1 { margin: 10px 0 12px; font-family: var(--gb-serif); font-size: clamp(38px, 5vw, 58px); line-height: 1; font-weight: 500; }
    .preco-destaque { display: grid; gap: 4px; margin: 18px 0 8px; padding: 14px 16px; border-left: 4px solid var(--gb-brass); background: var(--gb-surface-low); }
    .preco-destaque span { color: var(--gb-muted); font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
    .preco { display: block; font-family: var(--gb-serif); font-size: 34px; color: var(--gb-walnut); }
    .info > p { color: var(--gb-ink-2); line-height: 1.75; }
    dl { margin: 24px 0; border-top: 1px solid var(--gb-line); }
    dl div { display: grid; grid-template-columns: 120px 1fr; gap: 12px; padding: 14px 0; border-bottom: 1px solid var(--gb-line); }
    dt { color: var(--gb-muted); font-size: 12px; text-transform: uppercase; }
    dd { margin: 0; }
    .acoes { display: grid; grid-template-columns: auto 1fr; gap: 12px; }
    .acoes button { min-height: 52px; }
    .comprar { width: 100%; }
    .estado { min-height: 420px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
    .estado mat-icon { color: var(--gb-brass); }
    @media (max-width: 800px) { .detalhe { padding: 24px 16px 48px; } .conteudo { grid-template-columns: 1fr; gap: 28px; } }
  `,
})
export class ConjuntoDetalhe implements OnInit {
  readonly id = input.required<string>();
  private readonly service = inject(CatalogoService);
  protected readonly auth = inject(AuthService);
  private readonly listaDesejos = inject(ListaDesejosService);
  readonly desejo = signal(false);
  readonly alterandoDesejo = signal(false);
  readonly jogo = signal<JogoCliente | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal<HttpErrorResponse | null>(null);
  readonly abaImagem = signal<'principal' | 'tabuleiro' | 'kit-peca' | 'relogio'>('principal');
  readonly imagemAtiva = signal<{ id: number; url: string } | null>(null);
  readonly imagensDaAba = computed(() => {
    const jogo = this.jogo();
    if (!jogo) return [];
    return jogo.galeria.filter((imagem) => imagem.origem === this.abaImagem());
  });

  ngOnInit(): void {
    this.carregar();
  }

  constructor() {
    if (this.auth.getToken()) {
      this.listaDesejos.findMinhaLista().subscribe({
        next: (lista) => this.desejo.set(lista.jogos.some((jogo) => String(jogo.id) === this.id())),
      });
    }
  }

  alternarDesejo(jogo: JogoCliente): void {
    this.alterandoDesejo.set(true);
    const operacao = this.desejo()
      ? this.listaDesejos.remover(jogo.id)
      : this.listaDesejos.adicionar(jogo.id);
    operacao.subscribe({
      next: () => {
        this.desejo.update((atual) => !atual);
        this.alterandoDesejo.set(false);
      },
      error: () => this.alterandoDesejo.set(false),
    });
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.findById(this.id()).subscribe({
      next: (jogo) => {
        this.jogo.set(jogo);
        this.selecionarAba(this.abaImagem());
        this.carregando.set(false);
      },
      error: (erro: HttpErrorResponse) => { this.erro.set(erro); this.carregando.set(false); },
    });
  }

  selecionarAba(aba: 'principal' | 'tabuleiro' | 'kit-peca' | 'relogio'): void {
    this.abaImagem.set(aba);
    if (aba === 'principal') {
      this.imagemAtiva.set(null);
      return;
    }
    const primeira = this.jogo()?.galeria.find((imagem) => imagem.origem === aba) ?? null;
    this.imagemAtiva.set(primeira);
  }

  entrarParaComprar(): void {
    if (this.auth.getToken()) return;
    this.auth.login('/acesso');
  }
}
