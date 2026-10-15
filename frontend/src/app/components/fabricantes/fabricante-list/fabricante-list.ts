import { Component, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Fabricante } from '../../../models/fabricante.model';
import { FabricanteService } from '../../../services/fabricante.service';
import { ConfirmDialog, ConfirmDialogData } from '../../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-fabricante-list',
  imports: [MatTableModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, RouterLink],
  templateUrl: './fabricante-list.html',
  styleUrl: './fabricante-list.css',
})
export class FabricanteList implements OnInit {

  displayedColumns: string[] = ['numero', 'nome', 'cnpj', 'telefone', 'acao'];
  dataSource = new MatTableDataSource<Fabricante>();
  total = signal(0); // signal: atualiza o rodapé na aplicação zoneless

  constructor(private fabricanteService: FabricanteService,
              private snackBar: MatSnackBar,
              private dialog: MatDialog) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.fabricanteService.findAll().subscribe({
      next: (data) => {
        this.dataSource.data = data;
        this.total.set(data.length);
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

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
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
