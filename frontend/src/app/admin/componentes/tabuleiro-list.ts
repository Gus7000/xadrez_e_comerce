import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { Tabuleiro } from '../../models/admin.model';
import { TabuleiroService } from '../../services/tabuleiro.service';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

@Component({
  selector: 'app-tabuleiro-list',
  imports: [RouterLink, CurrencyPipe, ImagemUrlPipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  template: `
    <div class="gb-card">
      <div class="gb-toolbar">
        <mat-form-field appearance="outline" class="gb-search" subscriptSizing="dynamic">
          <mat-icon matPrefix>search</mat-icon>
          <mat-label>Buscar por tamanho, material ou fabricante</mat-label>
          <input matInput (keyup)="filtrar($event)">
        </mat-form-field>
        <span class="gb-spacer"></span>
        <a mat-flat-button routerLink="/admin/componentes/tabuleiros/new"><mat-icon>add</mat-icon> Novo tabuleiro</a>
      </div>
      @if (erroStatus() !== null) {
        <app-estado-vazio [status]="erroStatus()" rota="/admin/tabuleiro" titulo="Erro ao carregar" texto="Não foi possível carregar os tabuleiros." />
      } @else {
        <div class="gb-table-wrap">
          <table mat-table [dataSource]="dataSource" class="gb-table">
            <ng-container matColumnDef="tamanho"><th mat-header-cell *matHeaderCellDef>Tamanho</th><td mat-cell *matCellDef="let t">{{ t.tamanho }}</td></ng-container>
            <ng-container matColumnDef="material"><th mat-header-cell *matHeaderCellDef>Material</th><td mat-cell *matCellDef="let t">{{ t.material?.nome }}</td></ng-container>
            <ng-container matColumnDef="fabricante"><th mat-header-cell *matHeaderCellDef>Fabricante</th><td mat-cell *matCellDef="let t">{{ t.fabricante?.nome }}</td></ng-container>
            <ng-container matColumnDef="custo"><th mat-header-cell *matHeaderCellDef class="gb-num">Custo de produção</th><td mat-cell *matCellDef="let t" class="gb-num">{{ t.custoProducao | currency: 'BRL' }}</td></ng-container>
            <ng-container matColumnDef="imagem"><th mat-header-cell *matHeaderCellDef>Imagem</th><td mat-cell *matCellDef="let t" class="mini"><img [src]="(capa(t)?.url | imagemUrl) ?? 'assets/fallback-imagem.svg'" [alt]="'Imagem do tabuleiro ' + t.tamanho"></td></ng-container>
            <ng-container matColumnDef="acao">
              <th mat-header-cell *matHeaderCellDef class="gb-col-actions">Ações</th>
              <td mat-cell *matCellDef="let t" class="gb-col-actions">
                <a mat-icon-button aria-label="Editar" [routerLink]="['/admin/componentes/tabuleiros/edit', t.id]"><mat-icon>edit</mat-icon></a>
                <button mat-icon-button class="gb-btn-danger" aria-label="Excluir" (click)="excluir(t)"><mat-icon>delete</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="colunas"></tr>
            <tr mat-row *matRowDef="let row; columns: colunas"></tr>
            <tr class="mat-mdc-row gb-empty-row" *matNoDataRow><td class="mat-mdc-cell" [attr.colspan]="colunas.length">{{ carregando() ? 'Carregando...' : 'Nenhum tabuleiro encontrado.' }}</td></tr>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[5, 10, 25]" (page)="paginar($event)" aria-label="Páginas de tabuleiros" />
      }
    </div>
  `,
  styles: `.mini img { width: 44px; height: 44px; object-fit: cover; border: 1px solid var(--gb-line); border-radius: 3px; background: var(--gb-surface-high); }`,
})
export class TabuleiroList extends ListaBase<Tabuleiro> implements OnInit {
  private readonly service = inject(TabuleiroService);
  readonly colunas = ['imagem', 'tamanho', 'material', 'fabricante', 'custo', 'acao'];
  protected override mensagemVinculo = 'Não é possível excluir: este tabuleiro é usado em algum conjunto.';

  ngOnInit(): void {
    this.carregar();
  }

  protected buscar(page: number, pageSize: number, q: string) { return this.service.findPage(page, pageSize, q); }
  protected remover(t: Tabuleiro) { return this.service.delete(t.id); }
  protected descrever(t: Tabuleiro) { return `o tabuleiro ${t.tamanho} (${t.material?.nome})`; }
  capa(t: Tabuleiro) { return t.imagens?.find((i) => i.principal) ?? t.imagens?.[0] ?? null; }
}
