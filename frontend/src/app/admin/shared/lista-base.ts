import { Directive, ViewChild, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { Observable } from 'rxjs';
import { ConfirmDialog, ConfirmDialogData } from '../../components/confirm-dialog/confirm-dialog';
import { mensagemErro } from '../../core/http-erro';

// Comportamento comum das listas admin: carregar, filtrar no cliente, paginar e excluir com confirmação.
// (Os endpoints destes componentes devolvem a lista inteira; só /admin/peca é paginado no servidor.)
@Directive()
export abstract class ListaBase<T extends { id: number }> {
  protected readonly dialog = inject(MatDialog);
  protected readonly snackBar = inject(MatSnackBar);

  readonly dataSource = new MatTableDataSource<T>([]);
  readonly carregando = signal(true);
  readonly erroStatus = signal<number | null>(null);
  readonly filtro = signal('');

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    this.dataSource.paginator = p;
  }

  protected abstract buscar(): Observable<T[]>;
  protected abstract remover(item: T): Observable<void>;
  protected abstract descrever(item: T): string;
  protected mensagemVinculo = 'Não é possível excluir: o registro está vinculado a outro cadastro.';

  carregar(): void {
    this.carregando.set(true);
    this.buscar().subscribe({
      next: (lista) => {
        this.dataSource.data = lista;
        this.erroStatus.set(null);
        this.carregando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erroStatus.set(e.status);
        this.carregando.set(false);
      },
    });
  }

  filtrar(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value.trim().toLowerCase();
    this.filtro.set(valor);
    this.dataSource.filter = valor;
    this.dataSource.paginator?.firstPage();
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
