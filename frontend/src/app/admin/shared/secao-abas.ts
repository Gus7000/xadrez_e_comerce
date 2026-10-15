import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';

export interface Aba {
  rota: string;
  rotulo: string;
}

// Cabeçalho + abas de navegação de uma seção (ex.: Componentes, Cadastros auxiliares).
// Título, subtítulo e abas vêm do "data" da rota em app.routes.ts.
@Component({
  selector: 'app-secao-abas',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatTabsModule],
  template: `
    <section class="gb-page">
      <div class="gb-page-head">
        <div>
          <h1 class="gb-title">{{ titulo }}</h1>
          @if (subtitulo) { <p class="gb-subtitle">{{ subtitulo }}</p> }
        </div>
      </div>
      <nav mat-tab-nav-bar class="gb-tabs" [tabPanel]="painel">
        @for (aba of abas; track aba.rota) {
          <a mat-tab-link [routerLink]="aba.rota" routerLinkActive #rla="routerLinkActive" [active]="rla.isActive">
            {{ aba.rotulo }}
          </a>
        }
      </nav>
      <mat-tab-nav-panel #painel>
        <router-outlet />
      </mat-tab-nav-panel>
    </section>
  `,
})
export class SecaoAbas {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  readonly titulo: string = this.data['titulo'];
  readonly subtitulo: string | undefined = this.data['subtitulo'];
  readonly abas: Aba[] = this.data['abas'] ?? [];
}
