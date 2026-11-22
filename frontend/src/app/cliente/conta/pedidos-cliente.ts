import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { Pedido } from '../../models/admin.model';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { MePedidoService } from '../../services/me-pedido.service';

@Component({
  selector: 'app-pedidos-cliente',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, ImagemUrlPipe],
  template: `
    <section class="pagina">
      <a class="voltar" routerLink="/conta"><mat-icon>arrow_back</mat-icon> Minha conta</a>
      <header><span class="eyebrow">Área do cliente</span><h1>Meus pedidos</h1></header>
      @if (carregando()) {
        <div class="estado"><mat-spinner diameter="38" /><span>Carregando pedidos...</span></div>
      } @else if (erro()) {
        <div class="estado erro" role="alert"><mat-icon>cloud_off</mat-icon><strong>Não foi possível carregar seus pedidos.</strong><button mat-stroked-button type="button" (click)="carregar()">Tentar novamente</button></div>
      } @else if (!pedidos().length) {
        <div class="estado"><mat-icon>receipt_long</mat-icon><strong>Você ainda não fez nenhum pedido.</strong><a mat-flat-button routerLink="/catalogo">Ver catálogo</a></div>
      } @else {
        <div class="lista">
          @for (pedido of pedidos(); track pedido.id) {
            <article class="pedido">
              <header>
                <div><span>Pedido</span><strong>#{{ pedido.id }}</strong></div>
                <div><span>Data</span><strong>{{ pedido.dataCadastro | date:'dd/MM/yyyy' }}</strong></div>
                <div><span>Status</span><strong>{{ pedido.status.replace('_',' ') }}</strong></div>
                <strong class="total">{{ pedido.valorTotal | currency:'BRL' }}</strong>
              </header>
              @for (item of pedido.items; track item.id) {
                <div class="item">
                  @if (item.imagemUrl | imagemUrl; as imagem) {
                    <img [src]="imagem" [alt]="item.jogoNome">
                  } @else {
                    <div class="sem-imagem"><mat-icon>chess</mat-icon></div>
                  }
                  <span><strong>{{ item.quantidade }}× {{ item.jogoNome }}</strong><small>{{ item.precoUnitario | currency:'BRL' }} cada</small></span>
                  <strong>{{ item.totalItem | currency:'BRL' }}</strong>
                </div>
              }
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .pagina { max-width: 1080px; margin: 0 auto; padding: 32px 40px 72px; }
    .voltar { display: inline-flex; align-items: center; gap: 6px; color: var(--gb-ink-2); text-decoration: none; margin-bottom: 24px; }
    .eyebrow { color: var(--gb-brass); font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
    h1 { margin: 6px 0 24px; font-family: var(--gb-serif); font-size: 42px; font-weight: 500; }
    .lista { display: grid; gap: 16px; }
    .pedido { border: 1px solid var(--gb-line); background: var(--gb-surface); }
    .pedido > header { display: grid; grid-template-columns: repeat(3, 1fr) auto; gap: 16px; align-items: center; padding: 16px 20px; background: var(--gb-surface-low); border-bottom: 1px solid var(--gb-line); }
    .pedido > header div span, .pedido > header div strong { display: block; }
    .pedido > header div span { color: var(--gb-muted); font-size: 11px; text-transform: uppercase; }
    .total { font-family: var(--gb-serif); font-size: 21px; }
    .item { display: grid; grid-template-columns: 72px 1fr auto; align-items: center; gap: 16px; padding: 14px 20px; border-bottom: 1px solid var(--gb-line); }
    .item:last-child { border-bottom: 0; }
    .item img, .sem-imagem { width: 72px; height: 72px; object-fit: cover; background: var(--gb-surface-high); }
    .sem-imagem { display: grid; place-items: center; color: var(--gb-brass); }
    .item span { display: grid; gap: 4px; }
    .item small { color: var(--gb-muted); }
    .estado { min-height: 320px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
    .estado mat-icon { color: var(--gb-brass); }
    .erro mat-icon { color: var(--gb-danger); }
    @media (max-width: 700px) { .pagina { padding: 24px 16px 48px; } .pedido > header { grid-template-columns: repeat(2, 1fr); } .total { grid-column: span 2; } .item { grid-template-columns: 56px 1fr auto; } .item img, .sem-imagem { width: 56px; height: 56px; } }
  `,
})
export class PedidosCliente {
  private readonly service = inject(MePedidoService);
  readonly pedidos = signal<Pedido[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<HttpErrorResponse | null>(null);

  constructor() { this.carregar(); }

  carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.service.findTodos().subscribe({
      next: (pedidos) => { this.pedidos.set(pedidos); this.carregando.set(false); },
      error: (erro: HttpErrorResponse) => { this.erro.set(erro); this.carregando.set(false); },
    });
  }
}
