import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { JogoDesejo, ListaDesejosService } from '../../services/lista-desejos.service';
import { Botao, CardProduto, Esqueleto, Estado, JogoCard, Migalhas, TituloSecao } from '../../shared/ui';

/** Favoritos (lista de desejos da API), com o mesmo card do catálogo. */
@Component({
  selector: 'app-desejos-cliente',
  imports: [RouterLink, Botao, CardProduto, Esqueleto, Estado, Migalhas, TituloSecao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <gb-migalhas [itens]="[{ rotulo: 'Minha conta', link: '/conta' }, { rotulo: 'Favoritos' }]" />
    <gb-titulo-secao nivel="h1" tamanho="h2" rotulo="Sua conta">Favoritos</gb-titulo-secao>

    @if (carregando()) {
      <div class="grade" role="status" aria-label="Carregando favoritos">
        @for (i of [1, 2, 3]; track i) { <gb-esqueleto proporcao="4 / 5" /> }
      </div>
    } @else if (erro()) {
      <gb-estado tipo="erro" icone="cloud_off" titulo="Não foi possível carregar seus favoritos." texto="Tente de novo em instantes.">
        <button gbBotao type="button" (click)="carregar()">Tentar de novo</button>
      </gb-estado>
    } @else if (!jogos().length) {
      <gb-estado icone="favorite_border" titulo="Nenhum favorito ainda." texto="Toque no coração de um conjunto para guardá-lo aqui.">
        <a gbBotao routerLink="/catalogo">Ver a coleção</a>
      </gb-estado>
    } @else {
      <div class="grade">
        @for (jogo of jogos(); track jogo.id) {
          <gb-card-produto [jogo]="jogo" favorito [alterandoFavorito]="removendoId() === jogo.id" (alternarFavorito)="remover($event)" />
        }
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--gb-esp-5); }
    .grade { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--gb-esp-6) var(--gb-calha); }
    @media (max-width: 1100px) { .grade { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 480px) { .grade { grid-template-columns: 1fr; } }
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
      next: (lista) => { this.jogos.set(lista.jogos); this.carregando.set(false); },
      error: (erro: HttpErrorResponse) => { this.erro.set(erro); this.carregando.set(false); },
    });
  }

  remover(jogo: JogoCard): void {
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
