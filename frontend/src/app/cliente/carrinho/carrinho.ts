import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { JogoCliente } from '../../models/cliente.model';
import { CarrinhoService, QUANTIDADE_MAXIMA } from '../../services/carrinho.service';
import { CatalogoService } from '../../services/catalogo.service';
import { Logo } from '../../shared/logo/logo';
import { Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, TituloSecao } from '../../shared/ui';

/**
 * Carrinho (versão da Etapa 1): lista o que está no navegador com nome, foto e preço da API.
 * Não soma nada: subtotal, frete, taxas e descontos virão da API no checkout (Etapa 3).
 */
@Component({
  selector: 'app-carrinho',
  imports: [RouterLink, MatIconModule, ImagemUrlPipe, Logo, Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="gb-conteudo pagina">
      <gb-migalhas [itens]="[{ rotulo: 'Início', link: '/catalogo' }, { rotulo: 'Carrinho' }]" />
      <gb-titulo-secao nivel="h1" tamanho="h1">Carrinho</gb-titulo-secao>

      @if (!carrinho.itens().length) {
        <gb-estado icone="shopping_bag" titulo="Seu carrinho está vazio." texto="Que tal começar pela coleção?">
          <a gbBotao routerLink="/catalogo">Ver a coleção</a>
        </gb-estado>
      } @else if (erro()) {
        <gb-estado tipo="erro" icone="cloud_off" titulo="Não foi possível carregar o carrinho." texto="Tente de novo em instantes.">
          <button gbBotao type="button" (click)="carregar()">Tentar de novo</button>
        </gb-estado>
      } @else {
        <div class="grade">
          <ul class="itens" aria-label="Itens do carrinho">
            @for (item of linhas(); track item.jogoId) {
              <li class="item">
                @if (item.jogo; as jogo) {
                  <a class="foto" [routerLink]="['/catalogo', jogo.id]" tabindex="-1" aria-hidden="true">
                    @if (jogo.imagemPrincipalUrl | imagemUrl; as foto) { <img [src]="foto" alt=""> } @else { <app-logo variant="icone" /> }
                  </a>
                  <div class="dados">
                    <a class="nome" [routerLink]="['/catalogo', jogo.id]">{{ jogo.nome }}</a>
                    <span class="gb-pequeno">Preço unitário <gb-preco [valor]="jogo.preco" /></span>
                    <div class="qtd" role="group" [attr.aria-label]="'Quantidade de ' + jogo.nome">
                      <button gbBotao variante="secundario" somenteIcone tamanho="p" type="button" aria-label="Diminuir"
                              (click)="carrinho.alterarQuantidade(jogo.id, item.quantidade - 1)"><mat-icon>remove</mat-icon></button>
                      <output aria-live="polite">{{ item.quantidade }}</output>
                      <button gbBotao variante="secundario" somenteIcone tamanho="p" type="button" aria-label="Aumentar"
                              [disabled]="item.quantidade >= maximo" (click)="carrinho.alterarQuantidade(jogo.id, item.quantidade + 1)"><mat-icon>add</mat-icon></button>
                    </div>
                  </div>
                  <button gbBotao variante="texto" tamanho="p" type="button" (click)="carrinho.remover(jogo.id)">Remover</button>
                } @else if (carregando()) {
                  <gb-esqueleto proporcao="1" largura="96px" /><gb-esqueleto altura="1.5em" largura="60%" />
                } @else {
                  <span class="indisponivel">Este conjunto não está mais na coleção.</span>
                  <button gbBotao variante="texto" tamanho="p" type="button" (click)="carrinho.remover(item.jogoId)">Remover</button>
                }
              </li>
            }
          </ul>
          <aside class="resumo" aria-label="Resumo">
            <h2>Resumo</h2>
            <p class="gb-pequeno">Subtotal, frete, taxas e cupom são calculados pela loja na finalização.</p>
            <gb-aviso tipo="info">A finalização da compra chega na próxima etapa.</gb-aviso>
            <button gbBotao type="button" disabled>Finalizar compra</button>
            <a gbBotao variante="texto" tamanho="p" routerLink="/catalogo">Continuar comprando</a>
          </aside>
        </div>
      }
    </section>
  `,
  styles: `
    .pagina { display: grid; gap: var(--gb-esp-6); padding-block: var(--gb-esp-6) var(--gb-esp-8); }
    .grade { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: var(--gb-esp-7); align-items: start; }
    .itens { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--gb-cor-linha); }
    .item { display: grid; grid-template-columns: 96px 1fr auto; gap: var(--gb-esp-5); align-items: center; padding-block: var(--gb-esp-5);
      border-bottom: 1px solid var(--gb-cor-linha); }
    .foto { display: grid; place-items: center; width: 96px; aspect-ratio: 4 / 5; overflow: hidden; border-radius: var(--gb-raio-2);
      background: var(--gb-cor-superficie-2); color: var(--gb-cor-acento); font-size: 40px; }
    .foto img { width: 100%; height: 100%; object-fit: cover; }
    .dados { display: grid; gap: var(--gb-esp-2); }
    .nome { color: var(--gb-cor-texto); text-decoration: none; font: 400 var(--gb-fs-h4) / 1.3 var(--gb-fonte-serifa); }
    .nome:hover { color: var(--gb-cor-acento); }
    .gb-pequeno gb-preco { font-size: var(--gb-fs-pequeno); margin-left: var(--gb-esp-1); }
    .qtd { display: inline-flex; align-items: center; gap: var(--gb-esp-3); }
    output { min-width: 2ch; text-align: center; font-variant-numeric: tabular-nums; }
    .indisponivel { grid-column: 1 / 3; color: var(--gb-cor-texto-2); }
    .resumo { display: grid; gap: var(--gb-esp-4); padding: var(--gb-esp-5); background: var(--gb-cor-superficie); border-radius: var(--gb-raio-2); position: sticky; top: calc(var(--gb-topo) + var(--gb-esp-5)); }
    h2 { margin: 0; font: 400 var(--gb-fs-h3) / 1.25 var(--gb-fonte-serifa); }
    .resumo p { margin: 0; }
    @media (max-width: 900px) { .grade { grid-template-columns: 1fr; } .resumo { position: static; } }
    @media (max-width: 480px) { .item { grid-template-columns: 72px 1fr; } .foto { width: 72px; } .item > [gbBotao] { grid-column: 2; justify-self: start; } }
  `,
})
export class Carrinho {
  protected readonly carrinho = inject(CarrinhoService);
  private readonly catalogo = inject(CatalogoService);
  protected readonly maximo = QUANTIDADE_MAXIMA;
  private readonly jogos = signal<JogoCliente[] | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<HttpErrorResponse | null>(null);

  protected readonly linhas = computed(() => {
    const jogos = this.jogos();
    return this.carrinho.itens().map((item) => ({ ...item, jogo: jogos?.find((j) => j.id === item.jogoId) ?? null }));
  });

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.catalogo.findTodos().subscribe({
      next: (jogos) => { this.jogos.set(jogos); this.carregando.set(false); },
      error: (e: HttpErrorResponse) => { this.erro.set(e); this.carregando.set(false); },
    });
  }
}
