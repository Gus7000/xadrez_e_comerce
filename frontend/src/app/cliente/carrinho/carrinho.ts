import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';
import { JogoCliente } from '../../models/cliente.model';
import { mensagemLoja } from '../../core/erro-loja';
import { AuthService } from '../../services/auth.service';
import { CarrinhoService, tetoDe } from '../../services/carrinho.service';
import { CatalogoService } from '../../services/catalogo.service';
import { PreviaPedido } from '../checkout/previa-pedido';
import { ResumoValores } from '../checkout/resumo-valores';
import { Logo } from '../../shared/logo/logo';
import { Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, TituloSecao } from '../../shared/ui';

/** Situação do estoque de uma linha do carrinho (só exibição: quem recusa é a API). */
export function avisoLinha(quantidade: number, estoque: number | null | undefined): string | null {
  if (estoque === null || estoque === undefined || quantidade <= estoque) return null;
  if (estoque <= 0) return 'Esgotado. Remova este item para finalizar a compra.';
  return estoque === 1 ? 'Só resta 1 unidade. Diminua a quantidade para finalizar.' : `Só restam ${estoque} unidades. Diminua a quantidade para finalizar.`;
}

/**
 * Carrinho: o que está no navegador (jogoId e quantidade), com nome, foto, preço e estoque da API.
 * Logado, o resumo vem de POST /me/pedidos/previa; deslogado, só os preços unitários.
 * O front não soma nada. Item esgotado ganha aviso na linha e não é removido sozinho.
 */
@Component({
  selector: 'app-carrinho',
  imports: [RouterLink, MatIconModule, ImagemUrlPipe, Logo, Aviso, Botao, Esqueleto, Estado, Migalhas, Preco, TituloSecao, ResumoValores],
  providers: [PreviaPedido],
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
                              [disabled]="item.quantidade <= 1" (click)="carrinho.alterarQuantidade(jogo.id, item.quantidade - 1)"><mat-icon>remove</mat-icon></button>
                      <output aria-live="polite">{{ item.quantidade }}</output>
                      <button gbBotao variante="secundario" somenteIcone tamanho="p" type="button" aria-label="Aumentar"
                              [disabled]="item.quantidade >= teto(jogo.estoqueDisponivel)"
                              (click)="carrinho.alterarQuantidade(jogo.id, item.quantidade + 1, jogo.estoqueDisponivel)"><mat-icon>add</mat-icon></button>
                    </div>
                    @if (item.aviso; as aviso) { <gb-aviso tipo="aviso">{{ aviso }}</gb-aviso> }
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
            @if (logado) {
              @if (previa.previa(); as p) {
                <div class="valores" [class.atualizando]="previa.carregando()" [attr.aria-busy]="previa.carregando()">
                  <app-resumo-valores [valores]="p" />
                </div>
                <p class="gb-pequeno">Cupom e endereço você escolhe na finalização.</p>
              } @else if (previa.erro(); as e) {
                <gb-aviso tipo="erro">{{ mensagemPrevia(e) }}</gb-aviso>
              } @else {
                <div role="status" aria-label="Calculando valores"><gb-esqueleto altura="9em" /></div>
              }
            } @else {
              <p class="gb-pequeno">Os totais aparecem no checkout: subtotal, frete, taxas e cupom são calculados pela loja.</p>
            }
            <a gbBotao routerLink="/checkout">Finalizar compra</a>
            <a gbBotao variante="texto" tamanho="p" routerLink="/catalogo">Continuar comprando</a>
          </aside>
        </div>
      }
    </section>
  `,
  styles: `
    .pagina { display: grid; gap: var(--gb-esp-6); padding-block: var(--gb-esp-6) var(--gb-esp-8); }
    .grade { display: grid; grid-template-columns: minmax(0, 1fr) 21.25rem; gap: var(--gb-esp-7); align-items: start; }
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
    .resumo .gb-pequeno { color: var(--gb-cor-texto-2); }
    .valores { transition: opacity var(--gb-dur-2); }
    .valores.atualizando { opacity: .55; }
    .dados gb-aviso { margin-top: var(--gb-esp-1); }
    @media (max-width: 900px) { .grade { grid-template-columns: 1fr; } .resumo { position: static; } }
    @media (max-width: 480px) { .item { grid-template-columns: 72px 1fr; } .foto { width: 72px; } .item > [gbBotao] { grid-column: 2; justify-self: start; } }
  `,
})
export class Carrinho {
  protected readonly carrinho = inject(CarrinhoService);
  private readonly catalogo = inject(CatalogoService);
  protected readonly previa = inject(PreviaPedido);
  protected readonly logado = !!inject(AuthService).getToken();
  protected readonly teto = tetoDe;
  private readonly jogos = signal<JogoCliente[] | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<HttpErrorResponse | null>(null);

  protected readonly linhas = computed(() => {
    const jogos = this.jogos();
    return this.carrinho.itens().map((item) => {
      const jogo = jogos?.find((j) => j.id === item.jogoId) ?? null;
      return { ...item, jogo, aviso: jogo ? avisoLinha(item.quantidade, jogo.estoqueDisponivel) : null };
    });
  });

  constructor() {
    this.carregar();
    // Logado: toda mudança de quantidade refaz a prévia (com espera, cancelando a anterior).
    effect(() => {
      const items = this.carrinho.itens().map((i) => ({ jogoId: i.jogoId, quantidade: i.quantidade }));
      if (this.logado && items.length) this.previa.solicitar({ items, enderecoId: null, cupomCodigo: null });
    });
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.catalogo.findTodos().subscribe({
      next: (jogos) => { this.jogos.set(jogos); this.carregando.set(false); },
      error: (e: HttpErrorResponse) => { this.erro.set(e); this.carregando.set(false); },
    });
  }

  protected mensagemPrevia(e: HttpErrorResponse): string {
    return mensagemLoja(e, 'Não foi possível calcular os valores agora.') ?? 'Não foi possível calcular os valores agora.';
  }
}
