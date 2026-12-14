import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MAT_SELECT_CONFIG } from '@angular/material/select';
import { AuthService } from '../services/auth.service';
import { MeService } from '../services/me.service';
import { Cabecalho } from './layout/cabecalho';
import { Rodape } from './layout/rodape';
import { BotaoAcessibilidade } from '../shared/acessibilidade/botao-acessibilidade';

/**
 * Casca da loja: aplica o padrão (.gb-loja, frontend/DESIGN.md), header, conteúdo e rodapé.
 * Os tokens --gb-cor-* e o tema do Material da loja ficam em src/loja.scss.
 */
@Component({
  selector: 'app-cliente-layout',
  imports: [RouterOutlet, Cabecalho, Rodape, BotaoAcessibilidade],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'gb-loja' },
  // Painéis de mat-select abrem no overlay (fora deste elemento): levam o tema da loja junto.
  providers: [{ provide: MAT_SELECT_CONFIG, useValue: { overlayPanelClass: 'gb-loja' } }],
  template: `
    <a class="pular" href="#conteudo" (click)="irParaConteudo($event)">Pular para o conteúdo</a>
    <gb-cabecalho [sentinela]="sentinela" />
    <main id="conteudo" tabindex="-1">
      <div #sentinela class="sentinela" aria-hidden="true"></div>
      <router-outlet />
    </main>
    <gb-rodape />
    <gb-acessibilidade tema="loja" />
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100%; }
    main { flex: 1; position: relative; outline: none; }
    .sentinela { position: absolute; top: 0; left: 0; width: 1px; height: 1px; pointer-events: none; }
    .pular {
      position: fixed; top: var(--gb-esp-2); left: var(--gb-esp-2); z-index: 60; padding: var(--gb-esp-3) var(--gb-esp-4);
      background: var(--gb-cor-acento); color: var(--gb-cor-sobre-acento); font-weight: 600; text-decoration: none;
      border-radius: var(--gb-raio-1); transform: translateY(-200%);
    }
    .pular:focus { transform: none; }
  `,
})
export class ClienteLayout {
  private readonly documento = inject(DOCUMENT);

  constructor() {
    const auth = inject(AuthService);
    if (auth.getToken()) inject(MeService).carregar();
    // Fundo da loja no <html> (inclusive na rolagem "elástica"); sai ao ir para o admin.
    this.documento.documentElement.classList.add('gb-loja-pagina');
    inject(DestroyRef).onDestroy(() => this.documento.documentElement.classList.remove('gb-loja-pagina'));
  }

  protected irParaConteudo(evento: Event): void {
    evento.preventDefault();
    this.documento.getElementById('conteudo')?.focus();
  }
}
