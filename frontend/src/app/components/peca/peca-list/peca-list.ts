import { Component, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Peca } from '../../../models/peca';
import { Material } from '../../../models/material.model';
import { MaterialService } from '../../../services/material.service';
import { PecaService } from '../../../services/peca.service';
import { ConfirmDialog, ConfirmDialogData } from '../../confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-peca-list',
  imports: [MatTableModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatPaginatorModule, RouterLink],
  styleUrl: './peca-list.css',
  templateUrl: './peca-list.html',
})
export class PecaList implements OnInit {

  displayedColumns: string[] = ['numero', 'cor', 'tipo', 'material', 'diametroCm', 'alturaCm', 'acao'];
  dataSource = new MatTableDataSource<Peca>();
  // Estado em signals: a aplicação é zoneless (sem zone.js), então o template
  // só é atualizado quando um signal muda.
  totalItems = signal(0);
  pageSize = signal(5);
  pageIndex = signal(0);
  materiais = signal<Material[]>([]);
  materialSelecionado = signal<number | 'todos'>('todos');

  constructor(private pecaService: PecaService,
              private materialService: MaterialService,
              private snackBar: MatSnackBar,
              private dialog: MatDialog) {}

  ngOnInit(): void {
    this.materialService.findAll().subscribe({
      next: (materiais) => {
        this.materiais.set(materiais);
      },
      error: (erro: HttpErrorResponse) => {
        console.log('Erro ao carregar materiais', erro);
        this.exibirMensagem('Erro ao carregar os materiais.');
      }
    });
    this.carregar();
  }

  carregar(): void {
    const material = this.materialSelecionado();
    const req = material === 'todos'
      ? this.pecaService.findAll(this.pageIndex(), this.pageSize())
      : this.pecaService.findByMaterial(material, this.pageIndex(), this.pageSize());

    req.subscribe({
      next: (resposta) => {
        this.dataSource.data = resposta.items;
        this.totalItems.set(resposta.totalItems);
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

  paginar(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.carregar();
  }

  aplicarFiltro(): void {
    this.pageIndex.set(0);
    this.carregar();
  }

  limparFiltro(): void {
    this.materialSelecionado.set('todos');
    this.pageIndex.set(0);
    this.carregar();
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
