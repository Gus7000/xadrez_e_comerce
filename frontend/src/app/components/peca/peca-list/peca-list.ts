import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Peca } from '../../../models/peca';
import { PecaService } from '../../../services/peca.service';
import { ConfirmDialog, ConfirmDialogData } from '../../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-peca-list',
  imports: [MatTableModule, MatToolbarModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, RouterLink],
  styleUrl: './peca-list.css',
  templateUrl: './peca-list.html',
})
export class PecaList implements OnInit {

  displayedColumns: string[] = ['numero', 'cor', 'tipo', 'material', 'diametroCm', 'alturaCm', 'acao'];
  dataSource = new MatTableDataSource<Peca>();
  filtroCampo: 'todos' | 'cor' | 'tipo' | 'material' = 'todos';
  filtroValor = 'todos';

  constructor(private pecaService: PecaService,
              private snackBar: MatSnackBar,
              private dialog: MatDialog) {}

  ngOnInit(): void {
    this.dataSource.filterPredicate = (data, filter: string) => {
      const filtro = JSON.parse(filter) as { campo: string, valor: string };
      if (filtro.campo === 'todos' || filtro.valor === 'todos') {
        return true;
      }

      const valor = (data[filtro.campo as keyof Peca] ?? '') as string | number | { nome?: string };
      const texto = typeof valor === 'string'
        ? valor.toLowerCase()
        : typeof valor === 'number'
          ? valor.toString().toLowerCase()
          : (valor?.nome ?? '').toLowerCase();

      return texto.includes(filtro.valor.toLowerCase());
    };

    this.carregar();
  }

  carregar(): void {
    this.pecaService.findAll().subscribe({
      next: (data) => {
        this.dataSource.data = data;
      },
      error: (erro: HttpErrorResponse) => {
        console.log('Erro ao carregar peças', erro);
        if (erro.status === 401 || erro.status === 403) {
          this.exibirMensagem('Acesso negado. É necessário estar autenticado como ADMIN.');
        } else {
          this.exibirMensagem('Erro ao carregar as peças.');
        }
      }
    });
  }

  getOpcoesFiltro(): string[] {
    if (this.filtroCampo === 'cor') {
      return Array.from(new Set(this.dataSource.data.map((item) => item.cor))).filter(Boolean);
    }
    if (this.filtroCampo === 'tipo') {
      return Array.from(new Set(this.dataSource.data.map((item) => item.tipo))).filter(Boolean);
    }
    if (this.filtroCampo === 'material') {
      return Array.from(new Set(this.dataSource.data.map((item) => item.material?.nome ?? '').filter(Boolean)));
    }
    return [];
  }

  aplicarFiltro(): void {
    this.dataSource.filter = JSON.stringify({
      campo: this.filtroCampo,
      valor: this.filtroValor
    });
  }

  limparFiltro(): void {
    this.filtroCampo = 'todos';
    this.filtroValor = 'todos';
    this.dataSource.filter = JSON.stringify({ campo: 'todos', valor: 'todos' });
  }

  excluir(peca: Peca): void {
    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data: {
        titulo: 'Excluir peça',
        mensagem: `Deseja realmente excluir a peça de ${peca.tipo} em ${peca.cor}?`
      }
    });

    dialogRef.afterClosed().subscribe((confirmado) => {
      if (!confirmado) {
        return;
      }

      this.pecaService.delete(peca).subscribe({
        next: () => {
          this.exibirMensagem('Peça excluída com sucesso.');
          this.carregar();
        },
        error: (erro: HttpErrorResponse) => {
          console.log('Erro ao excluir peça', erro);

          if (erro.status === 500) {
            this.exibirMensagem('Não é possível excluir: esta peça está vinculada a algum kit');
          } else {
            const mensagem = this.mensagemDeErro(erro, 'Erro ao excluir a peça.');
            this.exibirMensagem(mensagem);
          }
        }
      });
    });
  }

  private mensagemDeErro(erro: HttpErrorResponse, padrao: string): string {
    if (erro.status === 401 || erro.status === 403) {
      return 'Acesso negado. É necessário estar autenticado como ADMIN.';
    }

    if (erro.error?.detail) {
      return erro.error.detail;
    }

    if (Array.isArray(erro.error?.errors) && erro.error.errors.length > 0) {
      return erro.error.errors[0]?.message ?? padrao;
    }

    return padrao;
  }

  exibirMensagem(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

}
