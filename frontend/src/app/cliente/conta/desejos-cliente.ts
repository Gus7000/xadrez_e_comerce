import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { JogoDesejo, ListaDesejosService } from '../../services/lista-desejos.service';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

@Component({
  selector: 'app-desejos-cliente',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, ImagemUrlPipe],
  template: `
    <section class="pagina">
      <a class="voltar" routerLink="/conta"><mat-icon>arrow_back</mat-icon> Minha conta</a>
      <header>
        <span class="eyebrow">Área do cliente</span>
        <h1>Lista de desejos</h1>
      </header>

      @if (carregando()) {
        <div class="estado"><mat-spinner diameter="38" /><span>Carregando lista de desejos...</span></div>
      } @else if (erro()) {
        <div class="estado erro" role="alert">
          <mat-icon>cloud_off</mat-icon>
          <strong>Não foi possível carregar sua lista.</strong>
          <button mat-stroked-button type="button" (click)="carregar()">Tentar novamente</button>
        </div>
      } @else if (!jogos().length) {
        <div class="estado">
          <mat-icon>favorite_border</mat-icon>
          <strong>Sua lista de desejos está vazia.</strong>
          <a mat-flat-button routerLink="/catalogo">Explorar catálogo</a>
        </div>
      } @else {
        <div class="grid">
          @for (jogo of jogos(); track jogo.id) {
            <article class="card">
              <div class="capa">
                @if (jogo.imagemPrincipalUrl | imagemUrl; as imagem) {
                  <img [src]="imagem" [alt]="jogo.nome">
                } @else {
                  <mat-icon>chess</mat-icon>
                }
              </div>
              <div class="conteudo">
                <h2>{{ jogo.nome }}</h2>
                <strong>{{ jogo.preco | currency:'BRL' }}</strong>
                <div class="acoes">
                  <a mat-stroked-button [routerLink]="['/catalogo', jogo.id]">Ver conjunto</a>
                  <button mat-icon-button type="button" class="remover" aria-label="Remover da lista de desejos"
                          [disabled]="removendoId() === jogo.id" (click)="remover(jogo)">
                    <mat-icon>favorite</mat-icon>
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .pagina { max-width: 1180px; margin: 0 auto; padding: 32px 40px 72px; }
    .voltar { display: inline-flex; align-items: center; gap: 6px; color: var(--gb-ink-2); text-decoration: none; margin-bottom: 24px; }
    .eyebrow { color: var(--gb-brass); font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
    h1 { margin: 6px 0 24px; font-family: var(--gb-serif); font-size: 42px; font-weight: 500; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
    .card { border: 1px solid var(--gb-line); background: var(--gb-surface); }
    .capa { aspect-ratio: 16 / 10; display: grid; place-items: center; background: var(--gb-surface-high); }
    .capa img { width: 100%; height: 100%; object-fit: cover; }
    .capa mat-icon { width: 52px; height: 52px; font-size: 52px; color: var(--gb-brass); }
    .conteudo { display: grid; gap: 10px; padding: 18px; }
    h2 { margin: 0; font-family: var(--gb-serif); font-size: 22px; font-weight: 500; }
    .conteudo > strong { font-family: var(--gb-serif); font-size: 20px; }
    .acoes { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 10px; border-top: 1px solid var(--gb-line); }
    .remover { color: var(--gb-brass); }
    .estado { min-height: 320px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
    .estado mat-icon { width: 44px; height: 44px; font-size: 44px; color: var(--gb-brass); }
    .erro mat-icon { color: var(--gb-danger); }
    @media (max-width: 900px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 620px) { .pagina { padding: 24px 16px 48px; } .grid { grid-template-columns: 1fr; } }
  `,
})
export class DesejosCliente {
  private readonly service = inject(ListaDesejosService);
  readonly jogos = signal<JogoDesejo[]>([]);
  readonly carregando = signal(true);
  readonly removendoId = signal<number | null>(null);
  readonly erro = signal<HttpErrorResponse | null>(null);

  constructor() {
    this.carregar();
  }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.service.findMinhaLista().subscribe({
      next: (lista) => {
        this.jogos.set(lista.jogos);
        this.carregando.set(false);
      },
      error: (erro: HttpErrorResponse) => {
        this.erro.set(erro);
        this.carregando.set(false);
      },
    });
  }

  remover(jogo: JogoDesejo): void {
    this.removendoId.set(jogo.id);
    this.service.remover(jogo.id).subscribe({
      next: () => {
        this.jogos.update((atuais) => atuais.filter((item) => item.id !== jogo.id));
        this.removendoId.set(null);
      },
      error: () => this.removendoId.set(null),
    });
  }
}
