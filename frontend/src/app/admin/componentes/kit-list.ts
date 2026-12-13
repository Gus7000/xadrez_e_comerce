import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { KitPeca } from '../../models/admin.model';
import { KitPecaService } from '../../services/kit-peca.service';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

@Component({
  selector: 'app-kit-list',
  imports: [RouterLink, CurrencyPipe, ImagemUrlPipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  template: `
    <div class="gb-card">
      <div class="gb-toolbar">
        <mat-form-field appearance="outline" class="gb-search" subscriptSizing="dynamic">
          <mat-icon matPrefix>search</mat-icon>
          <mat-label>Buscar por fabricante</mat-label>
          <input matInput (keyup)="filtrar($event)">
        </mat-form-field>
        <span class="gb-spacer"></span>
        <a mat-flat-button routerLink="/admin/componentes/kits/new"><mat-icon>add</mat-icon> Novo kit</a>
      </div>
      @if (erroStatus() !== null) {
        <app-estado-vazio [status]="erroStatus()" rota="/admin/kit-peca" titulo="Erro ao carregar" texto="Não foi possível carregar os kits." />
      } @else {
        <div class="gb-table-wrap">
          <table mat-table [dataSource]="dataSource" class="gb-table">
            <ng-container matColumnDef="id"><th mat-header-cell *matHeaderCellDef>Kit</th><td mat-cell *matCellDef="let k">#{{ k.id }}</td></ng-container>
            <ng-container matColumnDef="fabricante"><th mat-header-cell *matHeaderCellDef>Fabricante</th><td mat-cell *matCellDef="let k">{{ k.fabricante?.nome }}</td></ng-container>
            <ng-container matColumnDef="pecas">
              <th mat-header-cell *matHeaderCellDef>Peças</th>
              <td mat-cell *matCellDef="let k" class="pecas">
                <strong>{{ totalPecas(k) }} peças</strong>
                <span>{{ resumo(k) }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="custo"><th mat-header-cell *matHeaderCellDef class="gb-num">Custo de produção</th><td mat-cell *matCellDef="let k" class="gb-num">{{ k.custoProducao | currency: 'BRL' }}</td></ng-container>
            <ng-container matColumnDef="imagem"><th mat-header-cell *matHeaderCellDef>Imagem</th><td mat-cell *matCellDef="let k" class="mini"><img [src]="(capa(k)?.url | imagemUrl) ?? 'assets/fallback-imagem.svg'" [alt]="'Imagem do kit ' + k.id"></td></ng-container>
            <ng-container matColumnDef="acao">
              <th mat-header-cell *matHeaderCellDef class="gb-col-actions">Ações</th>
              <td mat-cell *matCellDef="let k" class="gb-col-actions">
                <a mat-icon-button aria-label="Editar" [routerLink]="['/admin/componentes/kits/edit', k.id]"><mat-icon>edit</mat-icon></a>
                <button mat-icon-button class="gb-btn-danger" aria-label="Excluir" (click)="excluir(k)"><mat-icon>delete</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="colunas"></tr>
            <tr mat-row *matRowDef="let row; columns: colunas"></tr>
            <tr class="mat-mdc-row gb-empty-row" *matNoDataRow><td class="mat-mdc-cell" [attr.colspan]="colunas.length">{{ carregando() ? 'Carregando...' : 'Nenhum kit encontrado.' }}</td></tr>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[5, 10, 25]" (page)="paginar($event)" aria-label="Páginas de kits" />
      }
    </div>
  `,
  styles: `.pecas { display: flex; flex-direction: column; gap: 2px; padding: 10px 16px; } .pecas span { color: var(--gb-muted); font-size: .75rem; } .mini img { width: 44px; height: 44px; object-fit: cover; border: 1px solid var(--gb-line); border-radius: 3px; background: var(--gb-surface-high); }`,
})
export class KitList extends ListaBase<KitPeca> implements OnInit {
  private readonly service = inject(KitPecaService);
  readonly colunas = ['imagem', 'id', 'fabricante', 'pecas', 'custo', 'acao'];
  protected override mensagemVinculo = 'Não é possível excluir: este kit é usado em algum conjunto.';

  ngOnInit(): void {
    this.carregar();
  }

  totalPecas(k: KitPeca): number {
    return k.itens?.reduce((s, i) => s + i.quantidade, 0) ?? 0;
  }

  resumo(k: KitPeca): string {
    return k.itens.map((i) => `${i.quantidade}× ${i.peca.tipo} ${i.peca.cor}`).join(' · ');
  }

  protected buscar(page: number, pageSize: number, q: string) { return this.service.findPage(page, pageSize, q); }
  protected remover(k: KitPeca) { return this.service.delete(k.id); }
  protected descrever(k: KitPeca) { return `o kit #${k.id} (${k.fabricante?.nome})`; }
  capa(k: KitPeca) { return k.imagens?.find((i) => i.principal) ?? k.imagens?.[0] ?? null; }
}
