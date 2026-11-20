import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { Fabricante } from '../../../models/fabricante.model';
import { FabricanteService } from '../../../services/fabricante.service';
import { ConfirmDialog, ConfirmDialogData } from '../../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-fabricante-list',
  imports: [MatTableModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatPaginatorModule, RouterLink],
  templateUrl: './fabricante-list.html',
  styleUrl: './fabricante-list.css',
})
export class FabricanteList implements OnInit {

  displayedColumns: string[] = ['numero', 'nome', 'cnpj', 'telefone', 'acao'];
  dataSource = new MatTableDataSource<Fabricante>();
  // Estado em signals: a aplicação é zoneless. Paginação e busca no servidor (PageResponse).
  totalItems = signal(0);
  pageSize = signal(10);
  pageIndex = signal(0);
  filtro = signal('');
  private readonly busca$ = new Subject<string>();
  private readonly destroyRef = inject(DestroyRef);

  constructor(private fabricanteService: FabricanteService,
              private snackBar: MatSnackBar,
              private dialog: MatDialog) {}

  ngOnInit(): void {
    // debounce: não dispara uma requisição por tecla
    this.busca$.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe((q) => {
      this.filtro.set(q);
      this.pageIndex.set(0);
      this.carregar();
    });
    this.carregar();
  }

  carregar(): void {
    this.fabricanteService.findPage(this.pageIndex(), this.pageSize(), this.filtro()).subscribe({
      next: (resposta) => {
        // a última página ficou vazia após uma exclusão: volta para a anterior
        if (resposta.items.length === 0 && this.pageIndex() > 0 && resposta.totalItems > 0) {
          this.pageIndex.set(resposta.totalPages - 1);
          this.carregar();
          return;
        }
        this.dataSource.data = resposta.items;
        this.totalItems.set(resposta.totalItems);
      },
      error: (erro: HttpErrorResponse) => {
        console.log('Erro ao carregar fabricantes', erro);
        if (erro.status === 401 || erro.status === 403) {
          this.exibirMensagem('Acesso negado. É necessário estar autenticado como ADMIN.');
        } else {
          this.exibirMensagem('Erro ao carregar os fabricantes.');
        }
      }
    });
  }

  paginar(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.carregar();
  }

  applyFilter(event: Event): void {
    this.busca$.next((event.target as HTMLInputElement).value.trim());
  }

  excluir(fabricante: Fabricante): void {
    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data: {
        titulo: 'Excluir fabricante',
        mensagem: `Deseja realmente excluir o fabricante "${fabricante.nome}"?`
      }
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (!confirmado) {
        return;
      }

      this.fabricanteService.delete(fabricante).subscribe({
        next: () => {
          this.exibirMensagem('Fabricante excluído com sucesso.');
          this.carregar();
        },
        error: (erro: HttpErrorResponse) => {
          console.log('Erro ao excluir fabricante', erro);
          if (erro.status === 500) {
            // Violação de chave estrangeira: o backend não mapeia e devolve 500.
            this.exibirMensagem('Não é possível excluir: este fabricante está vinculado a kits, tabuleiros ou relógios.');
          } else if (erro.status === 401 || erro.status === 403) {
            this.exibirMensagem('Acesso negado. É necessário estar autenticado como ADMIN.');
          } else {
            this.exibirMensagem(erro.error?.detail ?? 'Erro ao excluir o fabricante.');
          }
        }
      });
    });
  }

  exibirMensagem(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

}
