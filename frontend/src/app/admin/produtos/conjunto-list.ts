import { AfterViewInit, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, PercentPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { JogoXadrez } from '../../models/admin.model';
import { JogoXadrezService } from '../../services/jogo-xadrez.service';
import { ConfirmDialog, ConfirmDialogData } from '../../components/confirm-dialog/confirm-dialog';
import { mensagemErro } from '../../core/http-erro';
import { EstadoVazio } from '../shared/estado-vazio';

@Component({
  selector: 'app-conjunto-list',
  imports: [RouterLink, CurrencyPipe, PercentPipe, MatTableModule, MatPaginatorModule, MatSortModule, MatButtonModule,
    MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  templateUrl: './conjunto-list.html',
  styleUrl: './conjunto-list.css',
})
export class ConjuntoList implements OnInit, AfterViewInit {
  private readonly service = inject(JogoXadrezService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  readonly colunas = ['nome', 'composicao', 'preco', 'margem', 'estoque', 'acao'];
  readonly dataSource = new MatTableDataSource<JogoXadrez>([]);
  readonly carregando = signal(true);
  readonly erroStatus = signal<number | null>(null);
  readonly total = signal(0);
  readonly selecionado = signal<JogoXadrez | null>(null);

  readonly custoSelecionado = computed(() => this.custoComponentes(this.selecionado()));

  ngOnInit(): void {
    // Busca no nome do conjunto e nos nomes dos componentes
    this.dataSource.filterPredicate = (j, filtro) =>
      [j.nome, j.tabuleiro?.tamanho, j.tabuleiro?.material?.nome, j.kitPeca?.fabricante?.nome, j.relogio?.modelo]
        .filter(Boolean).join(' ').toLowerCase().includes(filtro);
    this.dataSource.sortingDataAccessor = (j, coluna) =>
      coluna === 'margem' ? this.margem(j) : coluna === 'estoque' ? j.estoqueDisponivel : coluna === 'preco' ? j.preco : j.nome;
    this.carregar();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  carregar(): void {
    this.carregando.set(true);
    this.service.findAll().subscribe({
      next: (lista) => {
        this.dataSource.data = lista;
        this.total.set(lista.length);
        this.erroStatus.set(null);
        this.carregando.set(false);
        const atual = this.selecionado();
        this.selecionado.set(lista.find((j) => j.id === atual?.id) ?? lista[0] ?? null);
      },
      error: (e: HttpErrorResponse) => {
        this.erroStatus.set(e.status);
        this.carregando.set(false);
      },
    });
  }

  filtrar(evento: Event): void {
    this.dataSource.filter = (evento.target as HTMLInputElement).value.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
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

  excluir(jogo: JogoXadrez): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: { titulo: 'Excluir conjunto', mensagem: `Deseja realmente excluir o conjunto "${jogo.nome}"?` },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.service.delete(jogo.id).subscribe({
          next: () => {
            this.aviso('Conjunto excluído com sucesso.');
            this.carregar();
          },
          error: (e: HttpErrorResponse) =>
            this.aviso(e.status === 500 ? 'Não é possível excluir: o conjunto está em pedidos ou listas de desejos.' : mensagemErro(e, 'Erro ao excluir o conjunto.')),
        });
      });
  }

  private aviso(msg: string): void {
    this.snackBar.open(msg, 'Fechar', { duration: 3500, verticalPosition: 'top' });
  }
}
