import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { Cupom } from '../../models/admin.model';
import { CupomService } from '../../services/cupom.service';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';
import { CupomForm } from './cupom-form';

@Component({
  selector: 'app-cupom-list',
  imports: [CurrencyPipe, DatePipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, EstadoVazio],
  template: `
    <section class="gb-page">
      <div class="gb-page-head">
        <div>
          <h1 class="gb-title">Gestão de cupons</h1>
          <p class="gb-subtitle">Descontos fixos, percentuais e frete grátis.</p>
        </div>
        <button mat-flat-button class="gb-btn-ink" type="button" (click)="abrir(null)"><mat-icon>add</mat-icon> Novo cupom</button>
      </div>

      <div class="kpis">
        <div class="gb-card kpi"><span class="gb-caps">Cupons ativos</span><strong class="gb-serif">{{ ativos() }}</strong></div>
        <div class="gb-card kpi"><span class="gb-caps">Usos realizados</span><strong class="gb-serif">{{ usos() }}</strong></div>
        <div class="gb-card kpi"><span class="gb-caps">Vencidos</span><strong class="gb-serif">{{ vencidos() }}</strong></div>
      </div>

      <div class="gb-card">
        <div class="gb-toolbar">
          <mat-form-field appearance="outline" class="gb-search" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <mat-label>Buscar código</mat-label>
            <input matInput (keyup)="filtrar($event)">
          </mat-form-field>
        </div>
        @if (erroStatus() !== null) {
          <app-estado-vazio [status]="erroStatus()" rota="/admin/cupom" titulo="Erro ao carregar" texto="Não foi possível carregar os cupons." />
        } @else {
          <div class="gb-table-wrap">
            <table mat-table [dataSource]="dataSource" class="gb-table">
              <ng-container matColumnDef="codigo"><th mat-header-cell *matHeaderCellDef>Código</th><td mat-cell *matCellDef="let c"><span class="codigo">{{ c.codigo }}</span></td></ng-container>
              <ng-container matColumnDef="tipo"><th mat-header-cell *matHeaderCellDef>Tipo</th><td mat-cell *matCellDef="let c"><span class="gb-chip gb-chip-neutral">{{ rotuloTipo[c.tipo] }}</span></td></ng-container>
              <ng-container matColumnDef="valor">
                <th mat-header-cell *matHeaderCellDef class="gb-num">Valor</th>
                <td mat-cell *matCellDef="let c" class="gb-num">
                  @switch (c.tipo) { @case ('PERCENTUAL') { {{ c.valor }}% } @case ('FIXO') { {{ c.valor | currency: 'BRL' }} } @default { — } }
                </td>
              </ng-container>
              <ng-container matColumnDef="validade"><th mat-header-cell *matHeaderCellDef>Validade</th><td mat-cell *matCellDef="let c" [class.vencido]="vencido(c)">{{ c.dataValidade ? (c.dataValidade | date: 'dd/MM/yyyy') : 'Sem validade' }}</td></ng-container>
              <ng-container matColumnDef="usos"><th mat-header-cell *matHeaderCellDef class="gb-num">Usos</th><td mat-cell *matCellDef="let c" class="gb-num">{{ c.usosRealizados ?? 0 }} / {{ c.usoMaximo ?? '∞' }}</td></ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let c">
                  @if (!c.ativo) { <span class="gb-chip gb-chip-neutral">Inativo</span> }
                  @else if (vencido(c)) { <span class="gb-chip gb-chip-danger">Vencido</span> }
                  @else { <span class="gb-chip gb-chip-ok">Ativo</span> }
                  @if (c.porUsuario) { <span class="gb-chip gb-chip-brass">1 por cliente</span> }
                </td>
              </ng-container>
              <ng-container matColumnDef="acao">
                <th mat-header-cell *matHeaderCellDef class="gb-col-actions">Ações</th>
                <td mat-cell *matCellDef="let c" class="gb-col-actions">
                  <button mat-icon-button aria-label="Editar" (click)="abrir(c)"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button class="gb-btn-danger" aria-label="Excluir" (click)="excluir(c)"><mat-icon>delete</mat-icon></button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="colunas"></tr>
              <tr mat-row *matRowDef="let row; columns: colunas"></tr>
              <tr class="mat-mdc-row gb-empty-row" *matNoDataRow><td class="mat-mdc-cell" [attr.colspan]="colunas.length">{{ carregando() ? 'Carregando...' : 'Nenhum cupom encontrado.' }}</td></tr>
            </table>
          </div>
          <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[5, 10, 25]" (page)="paginar($event)" aria-label="Páginas de cupons" />
        }
      </div>
    </section>
  `,
  styles: `
    .kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-bottom: 24px; }
    .kpi { padding: 20px 24px; display: flex; flex-direction: column; gap: 8px; }
    .kpi strong { font-size: 1.875rem; font-weight: 500; }
    .codigo { font-family: ui-monospace, monospace; letter-spacing: .06em; font-weight: 600; }
    .vencido { color: var(--gb-danger); }
    td .gb-chip + .gb-chip { margin-left: 6px; }
    @media (max-width: 760px) { .kpis { grid-template-columns: 1fr; } }
  `,
})
export class CupomList extends ListaBase<Cupom> implements OnInit {
  private readonly service = inject(CupomService);
  readonly colunas = ['codigo', 'tipo', 'valor', 'validade', 'usos', 'status', 'acao'];
  readonly rotuloTipo: Record<string, string> = { PERCENTUAL: 'Percentual', FIXO: 'Valor fixo', FRETEGRATIS: 'Frete grátis' };
  protected override mensagemVinculo = 'Não é possível excluir: o cupom já foi usado em pedidos. Desative-o.';

  private readonly lista = signal<Cupom[] | null>(null); // null = ainda não carregou / sem acesso
  readonly ativos = computed(() => this.lista()?.filter((c) => c.ativo && !this.vencido(c)).length ?? '—');
  readonly usos = computed(() => this.lista()?.reduce((s, c) => s + (c.usosRealizados ?? 0), 0) ?? '—');
  readonly vencidos = computed(() => this.lista()?.filter((c) => this.vencido(c)).length ?? '—');

  ngOnInit(): void {
    this.carregar();
  }

  // Recarregar (abrir a tela, salvar, excluir) também atualiza os indicadores; trocar de página não.
  override carregar(): void {
    super.carregar();
    // os indicadores somam todos os cupons, não só a página exibida
    this.service.findTodos().subscribe({ next: (l) => this.lista.set(l), error: () => this.lista.set(null) });
  }

  protected buscar(page: number, pageSize: number, q: string) {
    return this.service.findPage(page, pageSize, q);
  }

  vencido(c: Cupom): boolean {
    if (!c.dataValidade) return false;
    const hoje = new Date();
    const iso = new Date(hoje.getTime() - hoje.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return c.dataValidade < iso;
  }

  abrir(cupom: Cupom | null): void {
    this.dialog
      .open(CupomForm, {
        data: cupom,
        position: { right: '0', top: '0' },
        height: '100vh',
        width: '480px',
        maxWidth: '100vw',
        panelClass: 'gb-drawer',
      })
      .afterClosed()
      .subscribe((salvou) => {
        if (salvou) {
          this.aviso(cupom ? 'Cupom atualizado.' : 'Cupom criado.');
          this.carregar();
        }
      });
  }

  protected remover(c: Cupom) { return this.service.delete(c.id); }
  protected descrever(c: Cupom) { return `o cupom ${c.codigo}`; }
}
