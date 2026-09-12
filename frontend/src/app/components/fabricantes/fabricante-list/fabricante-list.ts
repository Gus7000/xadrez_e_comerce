import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Fabricante } from '../../../models/fabricante.model';
import { AuthService } from '../../../services/auth.service';
import { FabricanteService } from '../../../services/fabricante.service';
import { ConfirmDialog, ConfirmDialogData } from '../../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-fabricante-list',
  imports: [MatTableModule, MatToolbarModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, RouterLink],
  templateUrl: './fabricante-list.html',
  styleUrl: './fabricante-list.css',
})
export class FabricanteList implements OnInit {

  displayedColumns: string[] = ['numero', 'nome', 'cnpj', 'telefone', 'acao'];
  dataSource = new MatTableDataSource<Fabricante>();
  tokenAplicado = false;

  constructor(private fabricanteService: FabricanteService,
              private authService: AuthService,
              private snackBar: MatSnackBar,
              private dialog: MatDialog) {}

  ngOnInit(): void {
    this.tokenAplicado = !!this.authService.getToken();
    this.carregar();
  }

  carregar(): void {
    this.fabricanteService.findAll().subscribe({
      next: (data) => {
        this.dataSource.data = data;
      },
      error: (erro: HttpErrorResponse) => {
        console.log('Erro ao carregar fabricantes', erro);
        if (erro.status === 401 || erro.status === 403) {
          this.exibirMensagem('Acesso negado. Cole um token de ADMIN válido.');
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
            this.exibirMensagem('Acesso negado. Cole um token de ADMIN válido.');
          } else {
            this.exibirMensagem(erro.error?.detail ?? 'Erro ao excluir o fabricante.');
          }
        }
      });
    });
  }

  aplicarToken(token: string): void {
    this.authService.setToken(token);
    this.tokenAplicado = !!this.authService.getToken();
    this.carregar();
  }

  exibirMensagem(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

}
