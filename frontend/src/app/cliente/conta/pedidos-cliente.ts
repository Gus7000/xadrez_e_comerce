import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { mensagemLoja } from '../../core/erro-loja';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { Pedido } from '../../models/admin.model';
import { MePedidoService } from '../../services/me-pedido.service';
import { Logo } from '../../shared/logo/logo';
import { Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, Tag, TituloSecao } from '../../shared/ui';
import { STATUS_PEDIDO_CLIENTE, podeCancelar, rotuloStatusPedido } from '../pedido-status';

/** Pedidos do cliente. Valores e status exatamente como a API devolve; cancelar usa /cancelar. */
@Component({
  selector: 'app-pedidos-cliente',
  imports: [DatePipe, RouterLink, MatIconModule, ImagemUrlPipe, Logo, Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, Tag, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <gb-migalhas [itens]="[{ rotulo: 'Minha conta', link: '/conta' }, { rotulo: 'Pedidos' }]" />
    <gb-titulo-secao nivel="h1" tamanho="h2" rotulo="Sua conta">Pedidos</gb-titulo-secao>

    @if (carregando()) {
      <div class="lista" role="status" aria-label="Carregando pedidos">
        @for (i of [1, 2]; track i) { <gb-esqueleto altura="160px" /> }
      </div>
    } @else if (erro()) {
      <gb-estado tipo="erro" icone="cloud_off" titulo="Não foi possível carregar seus pedidos." texto="Tente de novo em instantes.">
        <button gbBotao type="button" (click)="carregar()">Tentar de novo</button>
      </gb-estado>
    } @else if (!pedidos().length) {
      <gb-estado icone="receipt_long" titulo="Você ainda não fez nenhum pedido." texto="Quando fizer, ele aparece aqui com o status de cada etapa.">
        <a gbBotao routerLink="/catalogo">Ver a coleção</a>
      </gb-estado>
    } @else {
      <div class="lista">
        @for (pedido of pedidos(); track pedido.id) {
          <article class="pedido" [attr.aria-labelledby]="'pedido-' + pedido.id">
            <header>
              <div><span class="gb-pequeno">Pedido</span><strong [id]="'pedido-' + pedido.id">nº {{ pedido.id }}</strong></div>
              <div><span class="gb-pequeno">Data</span><strong>{{ pedido.dataCadastro | date: 'dd/MM/yyyy' }}</strong></div>
              <div>
                <span class="gb-pequeno">Status</span>
                <gb-tag [variante]="pedido.status === 'CANCELADO' || pedido.status === 'ESTORNADO' ? 'neutra' : 'acento'">
                  {{ rotulo(pedido.status) }}
                </gb-tag>
              </div>
              <div class="total"><span class="gb-pequeno">Total</span><gb-preco [valor]="pedido.valorTotal" /></div>
              <a gbBotao variante="texto" tamanho="p" class="detalhes" [routerLink]="['/conta/pedidos', pedido.id]"
                 [attr.aria-label]="'Ver detalhes do pedido nº ' + pedido.id">Ver detalhes <mat-icon>arrow_forward</mat-icon></a>
            </header>

            <ul class="itens">
              @for (item of pedido.items; track item.id) {
                <li class="item">
                  <span class="foto">
                    @if (item.imagemUrl | imagemUrl; as imagem) { <img [src]="imagem" alt="" loading="lazy"> } @else { <app-logo variant="icone" /> }
                  </span>
                  <span class="nome">
                    <a [routerLink]="['/catalogo', item.jogoId]">{{ item.jogoNome }}</a>
                    <small>{{ item.quantidade }} × <gb-preco [valor]="item.precoUnitario" /></small>
                  </span>
                  <gb-preco [valor]="item.totalItem" />
                </li>
              }
            </ul>

            <footer>
              <dl class="valores">
                <div><dt>Subtotal</dt><dd><gb-preco [valor]="pedido.subtotal" /></dd></div>
                @if (pedido.desconto) { <div><dt>Desconto</dt><dd>− <gb-preco [valor]="pedido.desconto" /></dd></div> }
                <div><dt>Frete</dt><dd><gb-preco [valor]="pedido.frete" /></dd></div>
                <div><dt>Taxas</dt><dd><gb-preco [valor]="pedido.taxas" /></dd></div>
              </dl>
              @if (podeCancelar(pedido.status)) {
                <div class="cancelar">
                  @if (confirmando() === pedido.id) {
                    <p role="status">Cancelar o pedido nº {{ pedido.id }}?{{ pedido.status === 'PAGO' ? ' O pagamento será estornado.' : '' }}</p>
                    <button gbBotao variante="secundario" tamanho="p" type="button" [carregando]="cancelando() === pedido.id" (click)="cancelar(pedido)">Sim, cancelar</button>
                    <button gbBotao variante="texto" tamanho="p" type="button" [disabled]="cancelando() === pedido.id" (click)="confirmando.set(null)">Manter pedido</button>
                  } @else {
                    <button gbBotao variante="texto" tamanho="p" type="button" (click)="pedirConfirmacao(pedido.id)">Cancelar pedido</button>
                  }
                </div>
              }
            </footer>
            @if (retorno()?.id === pedido.id) {
              <gb-aviso [tipo]="retorno()!.tipo">{{ retorno()!.texto }}</gb-aviso>
            }
          </article>
        }
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--gb-esp-5); }
    .lista { display: grid; gap: var(--gb-esp-5); }
    .pedido { display: grid; gap: var(--gb-esp-4); padding: var(--gb-esp-5); background: var(--gb-cor-superficie); border-radius: var(--gb-raio-2); }
    .pedido > header { display: grid; grid-template-columns: repeat(3, auto) 1fr auto; gap: var(--gb-esp-4) var(--gb-esp-7); align-items: end;
      padding-bottom: var(--gb-esp-4); border-bottom: 1px solid var(--gb-cor-linha); }
    .pedido > header div { display: grid; gap: var(--gb-esp-1); justify-items: start; }
    .pedido > header strong { font-weight: 600; }
    .total { justify-items: end !important; }
    .detalhes { align-self: center; }
    .total gb-preco { font-size: var(--gb-fs-h4); }
    .itens { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--gb-esp-3); }
    .item { display: grid; grid-template-columns: 56px 1fr auto; gap: var(--gb-esp-4); align-items: center; }
    .foto { display: grid; place-items: center; width: 56px; aspect-ratio: 4 / 5; overflow: hidden; border-radius: var(--gb-raio-1);
      background: var(--gb-cor-superficie-2); color: var(--gb-cor-acento); font-size: 28px; }
    .foto img { width: 100%; height: 100%; object-fit: cover; }
    .nome { display: grid; gap: 2px; min-width: 0; }
    .nome a { color: var(--gb-cor-texto); text-decoration: none; font: 400 var(--gb-fs-corpo-g) / 1.3 var(--gb-fonte-serifa); }
    .nome a:hover { color: var(--gb-cor-acento); }
    .nome small { color: var(--gb-cor-texto-3); }
    footer { display: flex; justify-content: space-between; align-items: end; gap: var(--gb-esp-5); flex-wrap: wrap;
      padding-top: var(--gb-esp-4); border-top: 1px solid var(--gb-cor-linha); }
    .valores { display: flex; flex-wrap: wrap; gap: var(--gb-esp-2) var(--gb-esp-6); margin: 0; font-size: var(--gb-fs-pequeno); }
    .valores div { display: grid; gap: 2px; }
    dt { color: var(--gb-cor-texto-3); }
    dd { margin: 0; }
    .cancelar { display: flex; align-items: center; gap: var(--gb-esp-2); flex-wrap: wrap; }
    .cancelar p { margin: 0 var(--gb-esp-2) 0 0; color: var(--gb-cor-texto-2); }
    @media (max-width: 700px) {
      .pedido { padding: var(--gb-esp-4); }
      .pedido > header { grid-template-columns: 1fr 1fr; }
      .total { justify-items: start !important; }
    }
  `,
})
export class PedidosCliente {
  private readonly service = inject(MePedidoService);
  readonly pedidos = signal<Pedido[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal<HttpErrorResponse | null>(null);
  readonly confirmando = signal<number | null>(null);
  readonly cancelando = signal<number | null>(null);
  readonly retorno = signal<{ id: number; tipo: 'sucesso' | 'erro'; texto: string } | null>(null);

  protected readonly rotulo = rotuloStatusPedido;
  protected readonly podeCancelar = podeCancelar;
  protected readonly status = STATUS_PEDIDO_CLIENTE;

  constructor() {
    this.carregar();
  }

  carregar(silencioso = false): void {
    if (!silencioso) this.carregando.set(true);
    this.erro.set(null);
    this.service.findTodos().subscribe({
      next: (pedidos) => { this.pedidos.set(pedidos); this.carregando.set(false); },
      error: (erro: HttpErrorResponse) => { this.erro.set(erro); this.carregando.set(false); },
    });
  }

  pedirConfirmacao(id: number): void {
    this.retorno.set(null);
    this.confirmando.set(id);
  }

  cancelar(pedido: Pedido): void {
    this.cancelando.set(pedido.id);
    this.service.cancelar(pedido.id).subscribe({
      next: () => {
        this.cancelando.set(null);
        this.confirmando.set(null);
        this.retorno.set({ id: pedido.id, tipo: 'sucesso', texto: `Pedido nº ${pedido.id} cancelado.` });
        this.carregar(true); // status novo vem da API (CANCELADO ou ESTORNADO)
      },
      error: (e: HttpErrorResponse) => {
        this.cancelando.set(null);
        this.confirmando.set(null);
        this.retorno.set({ id: pedido.id, tipo: 'erro', texto: mensagemLoja(e, 'Não foi possível cancelar este pedido agora.') ?? 'Não foi possível cancelar este pedido agora.' });
      },
    });
  }
}
