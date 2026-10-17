import { Directive, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { Observable, Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { ConfirmDialog, ConfirmDialogData } from '../../components/confirm-dialog/confirm-dialog';
import { mensagemErro } from '../../core/http-erro';
import { PageResponse } from '../../models/page-response.model';

// Comportamento comum das listas admin: paginação e busca ("q") no servidor (PageResponse)
// e exclusão com confirmação. Estado em signals: a aplicação é zoneless.
// No template: <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" (page)="paginar($event)">
@Directive()
export abstract class ListaBase<T extends { id: number }> {
  protected readonly dialog = inject(MatDialog);
  protected readonly snackBar = inject(MatSnackBar);

  readonly dataSource = new MatTableDataSource<T>([]);
  readonly carregando = signal(true);
  readonly erroStatus = signal<number | null>(null);
  readonly filtro = signal('');
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly total = signal(0);

  private readonly busca$ = new Subject<string>();
  private requisicao?: Subscription;

  protected abstract buscar(page: number, pageSize: number, q: string): Observable<PageResponse<T>>;
  protected abstract remover(item: T): Observable<void>;
  protected abstract descrever(item: T): string;
  protected mensagemVinculo = 'Não é possível excluir: o registro está vinculado a outro cadastro.';

  constructor() {
    // debounce: não dispara uma requisição por tecla
    this.busca$.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed()).subscribe((q) => {
      this.filtro.set(q);
      this.pageIndex.set(0);
      this.carregarPagina();
    });
  }

  // Recarrega a página atual (após criar, editar ou excluir). Subclasses podem estender.
  carregar(): void {
    this.carregarPagina();
  }

  protected carregarPagina(): void {
    this.carregando.set(true);
    this.requisicao?.unsubscribe(); // descarta a resposta de uma página/busca anterior
    this.requisicao = this.buscar(this.pageIndex(), this.pageSize(), this.filtro()).subscribe({
      next: (resposta) => {
        // a última página ficou vazia (ex.: excluiu o único item dela): volta para a anterior
        if (resposta.items.length === 0 && this.pageIndex() > 0 && resposta.totalItems > 0) {
          this.pageIndex.set(resposta.totalPages - 1);
          this.carregarPagina();
          return;
        }
        this.dataSource.data = resposta.items;
        this.total.set(resposta.totalItems);
        this.aoCarregar(resposta.items);
        this.erroStatus.set(null);
        this.carregando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erroStatus.set(e.status);
        this.carregando.set(false);
      },
    });
  }

  // Gancho opcional, chamado com os itens da página recém-carregada
  protected aoCarregar(_itens: T[]): void {}

  paginar(evento: PageEvent): void {
    this.pageIndex.set(evento.pageIndex);
    this.pageSize.set(evento.pageSize);
    this.carregarPagina();
  }

  filtrar(evento: Event): void {
    this.busca$.next((evento.target as HTMLInputElement).value.trim());
  }

  excluir(item: T): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data: { titulo: 'Confirmar exclusão', mensagem: `Deseja realmente excluir ${this.descrever(item)}?` },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.remover(item).subscribe({
          next: () => {
            this.aviso('Excluído com sucesso.');
            this.carregar();
          },
          error: (e: HttpErrorResponse) => this.aviso(e.status === 500 ? this.mensagemVinculo : mensagemErro(e, 'Erro ao excluir.')),
        });
      });
  }

  protected aviso(msg: string): void {
    this.snackBar.open(msg, 'Fechar', { duration: 3500, verticalPosition: 'top' });
  }
}
