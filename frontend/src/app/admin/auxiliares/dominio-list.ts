import { Component, OnInit, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import { EnumItem } from '../../models/admin.model';
import { DominioService } from '../../services/dominio.service';
import { EstadoVazio } from '../shared/estado-vazio';

interface Grupo {
  titulo: string;
  icone: string;
  origem: string;
  itens: EnumItem[];
}

// Enums do domínio são fixos no código Java (não há CRUD): exibidos somente para consulta.
@Component({
  selector: 'app-dominio-list',
  imports: [MatIconModule, EstadoVazio],
  template: `
    <p class="gb-muted aviso"><mat-icon inline>info</mat-icon> Valores definidos como enum no backend; alteração exige mudança no código.</p>
    @if (erro()) {
      <div class="gb-card"><app-estado-vazio [status]="erro()" rota="/cliente/*" /></div>
    }
    <div class="grade">
      @for (g of grupos(); track g.titulo) {
        <article class="gb-card gb-card-pad">
          <h2 class="gb-card-title"><mat-icon>{{ g.icone }}</mat-icon> {{ g.titulo }}</h2>
          <ul>
            @for (i of g.itens; track i.id) {
              <li><span class="id gb-mono">{{ i.id }}</span>{{ i.nome }}</li>
            }
          </ul>
          <span class="gb-caps origem">{{ g.origem }}</span>
        </article>
      }
    </div>
  `,
  styles: `
    .aviso { display: flex; gap: 6px; align-items: center; margin: 0 0 16px; }
    .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
    .gb-card-title { display: flex; align-items: center; gap: 8px; }
    .gb-card-title mat-icon { color: var(--gb-brass); }
    ul { list-style: none; margin: 0 0 16px; padding: 0; }
    li { padding: 8px 0; border-top: 1px solid var(--gb-surface-high); display: flex; gap: 12px; }
    .id { color: var(--gb-muted); width: 20px; }
    .origem { font-size: .6875rem; color: var(--gb-muted); }
  `,
})
export class DominioList implements OnInit {
  private readonly service = inject(DominioService);
  readonly grupos = signal<Grupo[]>([]);
  readonly erro = signal<number | null>(null);

  ngOnInit(): void {
    forkJoin({ tipos: this.service.tiposPeca(), cores: this.service.cores(), mecanismos: this.service.mecanismos(), modos: this.service.modosTempo() })
      .subscribe({
        next: (r) =>
          this.grupos.set([
            { titulo: 'Tipos de peça', icone: 'category', origem: 'GET /cliente/tipo-peca', itens: r.tipos },
            { titulo: 'Cores', icone: 'palette', origem: 'GET /cliente/cor', itens: r.cores },
            { titulo: 'Mecanismos', icone: 'settings', origem: 'GET /cliente/mecanismo', itens: r.mecanismos },
            { titulo: 'Modos de tempo', icone: 'timer', origem: 'GET /cliente/modo-tempo', itens: r.modos },
          ]),
        error: (e) => this.erro.set(e.status),
      });
  }
}
