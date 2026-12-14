import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Observable, map } from 'rxjs';
import { Usuario } from '../../models/admin.model';
import { PageResponse } from '../../models/page-response.model';
import { UsuarioService } from '../../services/usuario.service';
import { ConfirmDialog, ConfirmDialogData } from '../../components/confirm-dialog/confirm-dialog';
import { mensagemErro } from '../../core/http-erro';
import { EstadoVazio } from '../shared/estado-vazio';
import { ListaBase } from '../shared/lista-base';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

type UsuarioLinha = Usuario & { id: number };

// Usuários vêm do Keycloak (via KeycloakAdminService no backend). A API não informa as roles,
// por isso a tela oferece promover/remover ADMIN pelo menu de ações.
@Component({
  selector: 'app-usuario-list',
  imports: [DatePipe, ImagemUrlPipe, MatTableModule, MatPaginatorModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatMenuModule, MatTooltipModule, EstadoVazio],
  template: `
    <section class="gb-page">
      <div class="gb-page-head">
        <div>
          <h1 class="gb-title">Gestão de usuários</h1>
        </div>
      </div>
      <div class="gb-card">
        <div class="gb-toolbar">
          <mat-form-field appearance="outline" class="gb-search" subscriptSizing="dynamic">
            <mat-icon matPrefix>search</mat-icon>
            <mat-label>Buscar por nome ou e-mail</mat-label>
            <input matInput (keyup)="filtrar($event)">
          </mat-form-field>
        </div>
        @if (erroStatus() !== null) {
          <app-estado-vazio [status]="erroStatus()" rota="/admin/usuarios" titulo="Erro ao carregar" texto="Não foi possível carregar os usuários." />
        } @else {
          <div class="gb-table-wrap">
            <table mat-table [dataSource]="dataSource" class="gb-table">
              <ng-container matColumnDef="usuario">
                <th mat-header-cell *matHeaderCellDef>Usuário</th>
                <td mat-cell *matCellDef="let u">
                  <div class="pessoa">
                    <span class="avatar">
                      @if (u.fotoUrl | imagemUrl; as foto) { <img [src]="foto" alt="Foto de perfil"> } @else { {{ iniciais(u) }} }
                    </span>
                    <div><strong>{{ u.nome || '—' }}</strong><span class="gb-muted">{{ u.email }}</span></div>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="cadastro"><th mat-header-cell *matHeaderCellDef>Cadastro</th><td mat-cell *matCellDef="let u">{{ u.dataCadastro ? (u.dataCadastro | date: 'dd/MM/yyyy') : '—' }}</td></ng-container>
              <ng-container matColumnDef="keycloak">
                <th mat-header-cell *matHeaderCellDef>ID Keycloak</th>
                <td mat-cell *matCellDef="let u"><span class="gb-mono gb-muted" [matTooltip]="u.keycloakId">{{ u.keycloakId?.slice(0, 8) }}…</span></td>
              </ng-container>
              <ng-container matColumnDef="acao">
                <th mat-header-cell *matHeaderCellDef class="gb-col-actions">Ações</th>
                <td mat-cell *matCellDef="let u" class="gb-col-actions">
                  <button mat-icon-button [matMenuTriggerFor]="menu" aria-label="Ações do usuário"><mat-icon>more_vert</mat-icon></button>
                  <mat-menu #menu="matMenu" xPosition="before">
                    <button mat-menu-item (click)="promover(u)"><mat-icon>arrow_upward</mat-icon> Promover a administrador</button>
                    <button mat-menu-item (click)="rebaixar(u)"><mat-icon>arrow_downward</mat-icon> Remover role ADMIN</button>
                    <button mat-menu-item class="perigo" (click)="excluir(u)"><mat-icon>delete</mat-icon> Excluir usuário</button>
                  </mat-menu>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="colunas"></tr>
              <tr mat-row *matRowDef="let row; columns: colunas"></tr>
              <tr class="mat-mdc-row gb-empty-row" *matNoDataRow><td class="mat-mdc-cell" [attr.colspan]="colunas.length">{{ carregando() ? 'Carregando...' : 'Nenhum usuário encontrado.' }}</td></tr>
            </table>
          </div>
          <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[5, 10, 25]" (page)="paginar($event)" aria-label="Páginas de usuários" />
        }
      </div>
    </section>
  `,
  styles: `
    .pessoa { display: flex; align-items: center; gap: 12px; padding: 8px 0; }
    .pessoa div { display: flex; flex-direction: column; }
    .pessoa span.gb-muted { font-size: .75rem; }
    .avatar { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; overflow: hidden; background: var(--gb-neutral-soft); color: var(--gb-ink-2); font-weight: 700; font-size: .8125rem; }
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    code { background: var(--gb-surface-high); padding: 1px 6px; border-radius: 2px; }
    .perigo, .perigo mat-icon { color: var(--gb-danger); }
  `,
})
export class UsuarioList extends ListaBase<UsuarioLinha> implements OnInit {
  private readonly service = inject(UsuarioService);
  readonly colunas = ['usuario', 'cadastro', 'keycloak', 'acao'];

  ngOnInit(): void {
    this.carregar();
  }

  iniciais(u: Usuario): string {
    return (u.nome || u.email || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  }

  promover(u: Usuario): void {
    this.confirmarAcao(`Promover ${u.email} a administrador?`, 'Promover', this.service.promover(u.keycloakId), 'Usuário promovido a ADMIN.');
  }

  rebaixar(u: Usuario): void {
    this.confirmarAcao(`Remover a role ADMIN de ${u.email}?`, 'Remover', this.service.removerAdmin(u.keycloakId), 'Role ADMIN removida.');
  }

  private confirmarAcao(mensagem: string, confirmar: string, acao: Observable<void>, sucesso: string): void {
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, { data: { titulo: 'Confirmar', mensagem, confirmar } })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        acao.subscribe({
          next: () => {
            this.aviso(sucesso);
            this.carregar();
          },
          error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Não foi possível concluir a ação.')),
        });
      });
  }

  // id local pode ser null para quem só existe no Keycloak; a tabela precisa de um id para o track
  protected buscar(page: number, pageSize: number, q: string): Observable<PageResponse<UsuarioLinha>> {
    return this.service.findPage(page, pageSize, q).pipe(
      map((r) => ({ ...r, items: r.items.map((u, i) => ({ ...u, id: u.id ?? -(page * pageSize + i + 1) })) }))
    );
  }

  protected remover(u: UsuarioLinha) { return this.service.delete(u.keycloakId); }
  protected descrever(u: UsuarioLinha) { return `o usuário ${u.email} (remove do Keycloak)`; }
}
