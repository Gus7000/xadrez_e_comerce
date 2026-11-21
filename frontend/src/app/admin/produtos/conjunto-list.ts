import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, PercentPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { JogoXadrez } from '../../models/admin.model';
import { JogoXadrezService } from '../../services/jogo-xadrez.service';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

@Component({
  selector: 'app-conjunto-list',
  imports: [RouterLink, CurrencyPipe, PercentPipe, ImagemUrlPipe, MatTableModule, MatPaginatorModule, MatButtonModule,
    MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  templateUrl: './conjunto-list.html',
  styleUrl: './conjunto-list.css',
})
export class ConjuntoList extends ListaBase<JogoXadrez> implements OnInit {
  private readonly service = inject(JogoXadrezService);

  readonly colunas = ['nome', 'composicao', 'preco', 'margem', 'estoque', 'acao'];
  readonly selecionado = signal<JogoXadrez | null>(null);
  protected override mensagemVinculo = 'Não é possível excluir: o conjunto está em pedidos ou listas de desejos.';

  readonly custoSelecionado = computed(() => this.custoComponentes(this.selecionado()));

  ngOnInit(): void {
    this.carregar();
  }

  // Mantém o conjunto selecionado se ele estiver na página; senão seleciona o primeiro
  protected override aoCarregar(lista: JogoXadrez[]): void {
    const atual = this.selecionado();
    this.selecionado.set(lista.find((j) => j.id === atual?.id) ?? lista[0] ?? null);
  }

  protected buscar(page: number, pageSize: number, q: string) {
    return this.service.findPage(page, pageSize, q);
  }

  protected remover(j: JogoXadrez) {
    return this.service.delete(j.id);
  }

  protected descrever(j: JogoXadrez) {
    return `o conjunto "${j.nome}"`;
  }

  custoComponentes(j: JogoXadrez | null): number {
    if (!j) {
      return 0;
    }
    return Number(j.kitPeca?.custoProducao ?? 0) + Number(j.tabuleiro?.custoProducao ?? 0) + Number(j.relogio?.custoProducao ?? 0);
  }

  margem(j: JogoXadrez): number {
    const custo = Number(j.custoProducao ?? this.custoComponentes(j));
    return j.preco > 0 ? (j.preco - custo) / j.preco : 0;
  }
}
