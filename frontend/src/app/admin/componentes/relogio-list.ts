import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { Relogio } from '../../models/admin.model';
import { RelogioService } from '../../services/relogio.service';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

@Component({
  selector: 'app-relogio-list',
  imports: [RouterLink, CurrencyPipe, ImagemUrlPipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  template: `
    <div class="gb-card">
      <div class="gb-toolbar">
        <mat-form-field appearance="outline" class="gb-search" subscriptSizing="dynamic">
          <mat-icon matPrefix>search</mat-icon>
          <mat-label>Buscar por modelo ou fabricante</mat-label>
          <input matInput (keyup)="filtrar($event)">
        </mat-form-field>
        <span class="gb-spacer"></span>
        <a mat-flat-button routerLink="/admin/componentes/relogios/new"><mat-icon>add</mat-icon> Novo relógio</a>
      </div>
      @if (erroStatus() !== null) {
        <app-estado-vazio [status]="erroStatus()" rota="/admin/relogio" titulo="Erro ao carregar" texto="Não foi possível carregar os relógios." />
      } @else {
        <div class="gb-table-wrap">
          <table mat-table [dataSource]="dataSource" class="gb-table">
            <ng-container matColumnDef="modelo"><th mat-header-cell *matHeaderCellDef>Modelo</th><td mat-cell *matCellDef="let r"><span class="gb-serif modelo">{{ r.modelo }}</span><br><span class="gb-muted">{{ r.dimensoes }}</span></td></ng-container>
            <ng-container matColumnDef="tipo">
              <th mat-header-cell *matHeaderCellDef>Tipo</th>
              <td mat-cell *matCellDef="let r">
                @if (r.relogioDigital) { <span class="gb-chip gb-chip-info">Digital</span> } @else { <span class="gb-chip gb-chip-brass">Analógico</span> }
              </td>
            </ng-container>
            <ng-container matColumnDef="detalhes">
              <th mat-header-cell *matHeaderCellDef>Detalhes</th>
              <td mat-cell *matCellDef="let r" class="gb-muted">
                @if (r.relogioDigital; as d) {
                  Incremento {{ d.incremento }}s · {{ d.modoTempo?.join(', ') }}{{ d.displayDuplo ? ' · display duplo' : '' }}{{ d.temBuzzer ? ' · buzzer' : '' }}
                } @else if (r.relogioAnalogico; as a) {
                  {{ a.mecanismo?.nome }}{{ a.temBandeira ? ' · com bandeira' : '' }}{{ a.necessitaPilha ? ' · usa pilha' : '' }}
                }
              </td>
            </ng-container>
            <ng-container matColumnDef="fabricante"><th mat-header-cell *matHeaderCellDef>Fabricante</th><td mat-cell *matCellDef="let r">{{ r.fabricante?.nome }}</td></ng-container>
            <ng-container matColumnDef="custo"><th mat-header-cell *matHeaderCellDef class="gb-num">Custo</th><td mat-cell *matCellDef="let r" class="gb-num">{{ r.custoProducao | currency: 'BRL' }}</td></ng-container>
            <ng-container matColumnDef="imagem"><th mat-header-cell *matHeaderCellDef>Imagem</th><td mat-cell *matCellDef="let r" class="mini"><img [src]="(capa(r)?.url | imagemUrl) ?? 'assets/fallback-imagem.svg'" [alt]="'Imagem do relógio ' + r.modelo"></td></ng-container>
            <ng-container matColumnDef="acao">
              <th mat-header-cell *matHeaderCellDef class="gb-col-actions">Ações</th>
              <td mat-cell *matCellDef="let r" class="gb-col-actions">
                <a mat-icon-button aria-label="Editar" [routerLink]="['/admin/componentes/relogios/edit', r.id]"><mat-icon>edit</mat-icon></a>
                <button mat-icon-button class="gb-btn-danger" aria-label="Excluir" (click)="excluir(r)"><mat-icon>delete</mat-icon></button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="colunas"></tr>
            <tr mat-row *matRowDef="let row; columns: colunas"></tr>
            <tr class="mat-mdc-row gb-empty-row" *matNoDataRow><td class="mat-mdc-cell" [attr.colspan]="colunas.length">{{ carregando() ? 'Carregando...' : 'Nenhum relógio encontrado.' }}</td></tr>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[5, 10, 25]" (page)="paginar($event)" aria-label="Páginas de relógios" />
      }
    </div>
  `,
  styles: `.modelo { font-size: 1.0625rem; } .mini img { width: 44px; height: 44px; object-fit: cover; border: 1px solid var(--gb-line); border-radius: 3px; background: var(--gb-surface-high); }`,
})
export class RelogioList extends ListaBase<Relogio> implements OnInit {
  private readonly service = inject(RelogioService);
  readonly colunas = ['imagem', 'modelo', 'tipo', 'detalhes', 'fabricante', 'custo', 'acao'];
  protected override mensagemVinculo = 'Não é possível excluir: este relógio é usado em algum conjunto.';

  ngOnInit(): void {
    this.carregar();
  }

  protected buscar(page: number, pageSize: number, q: string) { return this.service.findPage(page, pageSize, q); }
  protected remover(r: Relogio) { return this.service.delete(r.id); }
  protected descrever(r: Relogio) { return `o relógio "${r.modelo}"`; }
  capa(r: Relogio) { return r.imagens?.find((i) => i.principal) ?? r.imagens?.[0] ?? null; }
}
