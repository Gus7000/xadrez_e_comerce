import { Observable } from 'rxjs';
import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MaterialAdmin } from '../../models/admin.model';
import { MaterialAdminService } from '../../services/material-admin.service';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';

// Lista + painel lateral de cadastro/edição, como em "Cadastros auxiliares" do protótipo.
@Component({
  selector: 'app-material-list',
  imports: [ReactiveFormsModule, DatePipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  template: `
    <div class="gb-split">
      <div class="gb-card">
        <div class="gb-toolbar">
          <mat-form-field appearance="outline" class="gb-search" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <mat-label>Buscar material</mat-label>
            <input matInput (keyup)="filtrar($event)">
          </mat-form-field>
          <span class="gb-spacer"></span>
          
        </div>
        @if (erroStatus() !== null) {
          <app-estado-vazio [status]="erroStatus()" rota="/admin/material" titulo="Erro ao carregar" texto="Não foi possível carregar os materiais." />
        } @else {
          <table mat-table [dataSource]="dataSource" class="gb-table">
            <ng-container matColumnDef="nome"><th mat-header-cell *matHeaderCellDef>Nome</th><td mat-cell *matCellDef="let m">{{ m.nome }}</td></ng-container>
            <ng-container matColumnDef="cadastro"><th mat-header-cell *matHeaderCellDef>Cadastro</th><td mat-cell *matCellDef="let m">{{ m.dataCadastro | date: 'dd/MM/yyyy' }}</td></ng-container>
            <ng-container matColumnDef="acao">
              <th mat-header-cell *matHeaderCellDef class="gb-col-actions">Ações</th>
              <td mat-cell *matCellDef="let m" class="gb-col-actions">
                <button mat-icon-button aria-label="Editar" (click)="editar(m)"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button class="gb-btn-danger" aria-label="Excluir" (click)="excluir(m)"><mat-icon>delete</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="colunas"></tr>
            <tr mat-row *matRowDef="let row; columns: colunas" [class.editando]="editando()?.id === row.id"></tr>
            <tr class="mat-mdc-row gb-empty-row" *matNoDataRow><td class="mat-mdc-cell" [attr.colspan]="colunas.length">{{ carregando() ? 'Carregando...' : 'Nenhum material encontrado.' }}</td></tr>
          </table>
          <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[5, 10, 25]" (page)="paginar($event)" aria-label="Páginas de materiais" />
        }
      </div>

      <form class="gb-card" [formGroup]="form" (ngSubmit)="salvar()">
        <div class="cab"><h2 class="gb-serif">{{ editando() ? 'Editar material' : 'Novo material' }}</h2></div>
        <div class="gb-card-pad">
          <mat-form-field appearance="outline" class="largo">
            <mat-label>Nome</mat-label>
            <input matInput formControlName="nome" maxlength="100" placeholder="Ex.: Madeira de buxo">
            @if (form.controls.nome.hasError('required')) { <mat-error>O nome é obrigatório.</mat-error> }
            @if (form.controls.nome.hasError('minlength')) { <mat-error>Mínimo de 3 caracteres.</mat-error> }
            @if (form.controls.nome.hasError('apiError')) { <mat-error>{{ form.controls.nome.getError('apiError') }}</mat-error> }
          </mat-form-field>
          <div class="gb-actions-bar">
            <button mat-stroked-button type="button" (click)="novo()">Cancelar</button>
            <button mat-flat-button type="submit">Salvar</button>
          </div>
        </div>
      </form>
    </div>
  `,
  styles: `
    .cab { padding: 20px 24px; border-bottom: 1px solid var(--gb-line); }
    .cab h2 { margin: 0; font-size: 1.375rem; font-weight: 500; }
    .largo { width: 100%; }
    .editando td { background: var(--gb-surface-high); }
  `,
})
export class MaterialList extends ListaBase<MaterialAdmin> implements OnInit {
  private readonly service = inject(MaterialAdminService);
  private readonly fb = inject(FormBuilder);

  readonly colunas = ['nome', 'cadastro', 'acao'];
  readonly editando = signal<MaterialAdmin | null>(null);
  readonly form = this.fb.group({ nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]] });
  protected override mensagemVinculo = 'Não é possível excluir: o material está em uso por peças ou tabuleiros.';

  ngOnInit(): void {
    this.carregar();
  }

  novo(): void {
    this.editando.set(null);
    this.form.reset({ nome: '' });
  }

  editar(m: MaterialAdmin): void {
    this.editando.set(m);
    this.form.reset({ nome: m.nome });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const nome = this.form.value.nome!.trim();
    const atual = this.editando();
    (atual ? this.service.update(atual.id, nome) : this.service.create(nome) as Observable<unknown>).subscribe({
      next: () => {
        this.aviso(atual ? 'Material atualizado.' : 'Material cadastrado.');
        this.novo();
        this.carregar();
      },
      error: (e: HttpErrorResponse) => {
        aplicarErrosNoForm(this.form, e);
        this.aviso(mensagemErro(e, 'Erro ao salvar o material.'));
      },
    });
  }

  protected buscar(page: number, pageSize: number, q: string) { return this.service.findPage(page, pageSize, q); }
  protected remover(m: MaterialAdmin) { return this.service.delete(m.id); }
  protected descrever(m: MaterialAdmin) { return `o material "${m.nome}"`; }
}
