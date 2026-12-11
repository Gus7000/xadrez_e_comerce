import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { JogoXadrez } from '../../models/admin.model';
import { AvaliacaoAdmin } from '../../models/avaliacao.model';
import { AvaliacaoAdminService } from '../../services/avaliacao-admin.service';
import { JogoXadrezService } from '../../services/jogo-xadrez.service';
import { Estrelas, NOTAS } from '../../shared/ui';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';

/**
 * Moderação de avaliações: publicadas na hora pelos clientes que receberam o conjunto;
 * aqui o admin lista (paginado no servidor, filtros por conjunto e nota) e remove com confirmação.
 */
@Component({
  selector: 'app-avaliacao-list',
  imports: [DatePipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatSelectModule, EstadoVazio, Estrelas],
  template: `
    <section class="gb-page">
      <div class="gb-page-head">
        <div>
          <h1 class="gb-title">Avaliações</h1>
          <p class="gb-subtitle">Notas e comentários de quem recebeu o conjunto. Publicadas na hora; remova o que violar as regras da loja.</p>
        </div>
      </div>

      <div class="gb-card">
        <div class="gb-toolbar filtros">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Conjunto</mat-label>
            <mat-select [value]="jogoId()" (selectionChange)="filtrarJogo($event.value)">
              <mat-option [value]="null">Todos os conjuntos</mat-option>
              @for (j of jogos(); track j.id) { <mat-option [value]="j.id">{{ j.nome }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Nota</mat-label>
            <mat-select [value]="nota()" (selectionChange)="filtrarNota($event.value)">
              <mat-option [value]="null">Todas as notas</mat-option>
              @for (n of notas; track n) { <mat-option [value]="n">{{ n }} {{ n === 1 ? 'estrela' : 'estrelas' }}</mat-option> }
            </mat-select>
          </mat-form-field>
        </div>
        @if (erroStatus() !== null) {
          <app-estado-vazio [status]="erroStatus()" rota="/admin/avaliacoes" titulo="Erro ao carregar" texto="Não foi possível carregar as avaliações." />
        } @else {
          <div class="gb-table-wrap">
            <table mat-table [dataSource]="dataSource" class="gb-table">
              <ng-container matColumnDef="data"><th mat-header-cell *matHeaderCellDef>Data</th><td mat-cell *matCellDef="let a">{{ a.dataCadastro | date: 'dd/MM/yyyy HH:mm' }}</td></ng-container>
              <ng-container matColumnDef="conjunto"><th mat-header-cell *matHeaderCellDef>Conjunto</th><td mat-cell *matCellDef="let a">{{ a.jogoNome }}</td></ng-container>
              <ng-container matColumnDef="nota">
                <th mat-header-cell *matHeaderCellDef>Nota</th>
                <td mat-cell *matCellDef="let a"><gb-estrelas [valor]="a.nota" tamanho="p" /></td>
              </ng-container>
              <ng-container matColumnDef="comentario">
                <th mat-header-cell *matHeaderCellDef>Comentário</th>
                <td mat-cell *matCellDef="let a" class="comentario">@if (a.comentario) { {{ a.comentario }} } @else { <span class="sem">Sem comentário</span> }</td>
              </ng-container>
              <ng-container matColumnDef="autor">
                <th mat-header-cell *matHeaderCellDef>Cliente</th>
                <td mat-cell *matCellDef="let a"><span class="autor">{{ a.usuarioNome || a.autor }}</span><small>{{ a.usuarioEmail }}</small></td>
              </ng-container>
              <ng-container matColumnDef="acao">
                <th mat-header-cell *matHeaderCellDef class="gb-col-actions">Ações</th>
                <td mat-cell *matCellDef="let a" class="gb-col-actions">
                  <button mat-icon-button class="gb-btn-danger" [attr.aria-label]="'Remover avaliação de ' + (a.usuarioNome || a.autor) + ' para ' + a.jogoNome" (click)="excluir(a)"><mat-icon>delete</mat-icon></button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="colunas"></tr>
              <tr mat-row *matRowDef="let row; columns: colunas"></tr>
              <tr class="mat-mdc-row gb-empty-row" *matNoDataRow><td class="mat-mdc-cell" [attr.colspan]="colunas.length">{{ carregando() ? 'Carregando...' : 'Nenhuma avaliação encontrada.' }}</td></tr>
            </table>
          </div>
          <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[5, 10, 25]" (page)="paginar($event)" aria-label="Páginas de avaliações" />
        }
      </div>
    </section>
  `,
  styles: `
    .filtros { display: flex; gap: 16px; flex-wrap: wrap; }
    .filtros mat-form-field { min-width: 220px; }
    .comentario { max-width: 32rem; white-space: pre-line; overflow-wrap: anywhere; }
    .sem { color: var(--gb-muted); font-style: italic; }
    .autor { display: block; }
    td small { color: var(--gb-muted); }
  `,
})
export class AvaliacaoList extends ListaBase<AvaliacaoAdmin> implements OnInit {
  private readonly service = inject(AvaliacaoAdminService);
  private readonly jogoService = inject(JogoXadrezService);
  readonly colunas = ['data', 'conjunto', 'nota', 'comentario', 'autor', 'acao'];
  readonly notas = NOTAS;
  readonly jogos = signal<JogoXadrez[]>([]);
  readonly jogoId = signal<number | null>(null);
  readonly nota = signal<number | null>(null);

  ngOnInit(): void {
    this.carregar();
    this.jogoService.findTodos().subscribe({ next: (j) => this.jogos.set(j), error: () => this.jogos.set([]) });
  }

  filtrarJogo(jogoId: number | null): void {
    this.jogoId.set(jogoId);
    this.pageIndex.set(0);
    this.carregar();
  }

  filtrarNota(nota: number | null): void {
    this.nota.set(nota);
    this.pageIndex.set(0);
    this.carregar();
  }

  // Sem busca textual: os filtros são conjunto e nota (o "q" da base fica sem uso).
  protected buscar(page: number, pageSize: number) {
    return this.service.findPage(page, pageSize, { jogoId: this.jogoId(), nota: this.nota() });
  }

  protected remover(a: AvaliacaoAdmin) { return this.service.delete(a.id); }
  protected descrever(a: AvaliacaoAdmin) { return `a avaliação de ${a.usuarioNome || a.autor} para "${a.jogoNome}"`; }
}
