import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Fabricante } from '../../../models/fabricante.model';
import { AuthService } from '../../../services/auth.service';
import { FabricanteService } from '../../../services/fabricante.service';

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
              private snackBar: MatSnackBar) {}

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
