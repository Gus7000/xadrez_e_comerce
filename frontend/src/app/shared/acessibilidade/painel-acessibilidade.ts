import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { AcessibilidadeService, Contraste, PreferenciasA11y, TamanhoTexto } from '../../core/acessibilidade/acessibilidade.service';
import { LeitorVozService } from '../../core/acessibilidade/leitor-voz.service';

type OpcaoLiga = Extract<keyof PreferenciasA11y, 'espacamento' | 'fonteLegivel' | 'destacarLinks' | 'cinza' | 'pausarAnimacoes'>;

/**
 * Painel de acessibilidade (aberto num Overlay do CDK pelo BotaoAcessibilidade). É um diálogo
 * modal: foco preso, Esc fecha e o foco volta ao botão (quem abre cuida disso).
 * Cores pelos nomes --gb-* do admin, que a loja remapeia para os tokens dela (loja.scss).
 */
@Component({
  selector: 'gb-painel-acessibilidade',
  imports: [A11yModule, MatButtonToggleModule, MatIconModule, MatSlideToggleModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'gb-a11y-painel',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'gb-a11y-titulo',
  },
  template: `
    <div class="caixa" cdkTrapFocus>
      <div class="topo">
        <h2 id="gb-a11y-titulo" class="titulo">Acessibilidade</h2>
        <button type="button" class="fechar" aria-label="Fechar o painel de acessibilidade" (click)="fechar.emit()">
          <mat-icon aria-hidden="true">close</mat-icon>
        </button>
      </div>

      <div class="corpo">
        <section class="grupo" aria-labelledby="gb-a11y-texto">
          <h3 id="gb-a11y-texto" class="rotulo">Tamanho do texto</h3>
          <mat-button-toggle-group hideSingleSelectionIndicator aria-labelledby="gb-a11y-texto"
                                   [value]="a11y.texto()" (change)="a11y.definir('texto', $any($event.value))">
            @for (t of tamanhos; track t) {
              <mat-button-toggle [value]="t">{{ t }}%</mat-button-toggle>
            }
          </mat-button-toggle-group>
        </section>

        <section class="grupo" aria-labelledby="gb-a11y-contraste">
          <h3 id="gb-a11y-contraste" class="rotulo">Contraste</h3>
          @if (a11y.coresDoSistema()) {
            <p class="nota">O alto contraste do sistema está ativo e já define as cores.</p>
          } @else {
            <mat-button-toggle-group hideSingleSelectionIndicator aria-labelledby="gb-a11y-contraste"
                                     [value]="a11y.contraste()" (change)="a11y.definir('contraste', $any($event.value))">
              @for (c of contrastes; track c.valor) {
                <mat-button-toggle [value]="c.valor">{{ c.rotulo }}</mat-button-toggle>
              }
            </mat-button-toggle-group>
          }
        </section>

        <section class="grupo" aria-labelledby="gb-a11y-leitura">
          <h3 id="gb-a11y-leitura" class="rotulo">Leitura e movimento</h3>
          <div class="chaves">
            @for (o of opcoes; track o.chave) {
              <mat-slide-toggle [checked]="a11y.preferencias()[o.chave]" (change)="a11y.definir(o.chave, $event.checked)">
                {{ o.rotulo }}
              </mat-slide-toggle>
            }
          </div>
        </section>

        @if (leitor.suportado()) {
          <section class="grupo" aria-labelledby="gb-a11y-ouvir">
            <h3 id="gb-a11y-ouvir" class="rotulo">Ouvir o texto</h3>
            <div class="acoes">
              <button type="button" class="acao" (click)="lerPagina()"><mat-icon aria-hidden="true">article</mat-icon>Ler esta página</button>
              <button type="button" class="acao" (click)="lerSelecao()"><mat-icon aria-hidden="true">format_quote</mat-icon>Ler a seleção</button>
              @if (leitor.estado() === 'pausado') {
                <button type="button" class="acao" (click)="leitor.continuar()"><mat-icon aria-hidden="true">play_arrow</mat-icon>Continuar</button>
              } @else {
                <button type="button" class="acao" [disabled]="leitor.estado() !== 'lendo'" (click)="leitor.pausar()"><mat-icon aria-hidden="true">pause</mat-icon>Pausar</button>
              }
              <button type="button" class="acao" [disabled]="leitor.estado() === 'parado'" (click)="leitor.parar()"><mat-icon aria-hidden="true">stop</mat-icon>Parar</button>
            </div>
            @if (semSelecao()) {
              <p class="nota">Selecione um trecho da página e tente de novo.</p>
            }
            <h4 id="gb-a11y-velocidade" class="rotulo rotulo-menor">Velocidade</h4>
            <mat-button-toggle-group hideSingleSelectionIndicator aria-labelledby="gb-a11y-velocidade"
                                     [value]="leitor.velocidade()" (change)="leitor.definirVelocidade($event.value)">
              @for (v of velocidades; track v) {
                <mat-button-toggle [value]="v">{{ rotuloVelocidade(v) }}</mat-button-toggle>
              }
            </mat-button-toggle-group>
          </section>
        }
      </div>

      <div class="rodape">
        <button type="button" class="acao restaurar" [disabled]="!a11y.alterado()" (click)="a11y.restaurar()">
          <mat-icon aria-hidden="true">restart_alt</mat-icon>Restaurar padrão
        </button>
        <p class="nota">Atalho: <kbd>Alt</kbd> + <kbd>A</kbd></p>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block; box-sizing: border-box; width: min(25rem, calc(100vw - 1rem)); max-height: inherit;
      background: var(--gb-surface); color: var(--gb-ink); border: 1px solid var(--gb-muted); border-radius: 8px;
      font-family: var(--gb-sans); font-size: 1rem; line-height: 1.4; overflow: hidden;
      box-shadow: 0 12px 32px rgb(0 0 0 / .28);
      /* Opção escolhida: latão com o texto da superfície (loja 10:1, admin 6:1, alto contraste ≥ 9:1). */
      --mat-button-toggle-selected-state-background-color: var(--gb-brass);
      --mat-button-toggle-selected-state-text-color: var(--gb-surface);
      --mat-button-toggle-text-color: var(--gb-ink);
      --mat-button-toggle-divider-color: var(--gb-muted);
    }
    .caixa { display: flex; flex-direction: column; max-height: inherit; }
    .topo { display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding: .75rem .75rem .75rem 1.25rem; border-bottom: 1px solid var(--gb-line); }
    .titulo { margin: 0; font: 500 1.375rem/1.2 var(--gb-serif); }
    .corpo { overflow-y: auto; padding: .5rem 1.25rem 1rem; display: grid; gap: 1.25rem; }
    .grupo { display: grid; gap: .5rem; }
    .rotulo { margin: 0; font-size: .75rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--gb-ink-2); }
    .rotulo-menor { margin-top: .25rem; }
    .nota { margin: 0; font-size: .875rem; color: var(--gb-ink-2); }
    mat-button-toggle-group { flex-wrap: wrap; width: fit-content; max-width: 100%; }
    .chaves { display: grid; gap: .25rem; }
    .chaves mat-slide-toggle { min-height: 44px; display: flex; align-items: center; }
    .acoes { display: flex; flex-wrap: wrap; gap: .5rem; }
    .acao, .fechar {
      display: inline-flex; align-items: center; gap: .375rem; min-height: 44px; padding: 0 .875rem; box-sizing: border-box;
      border: 1px solid var(--gb-muted); border-radius: 4px; background: transparent; color: var(--gb-ink);
      font: 500 .875rem/1.2 var(--gb-sans); cursor: pointer;
    }
    .acao .mat-icon { color: var(--gb-brass); }
    .acao:disabled { opacity: .55; cursor: not-allowed; }
    .fechar { width: 44px; padding: 0; justify-content: center; border-color: transparent; }
    .acao:focus-visible, .fechar:focus-visible { outline: 3px solid var(--gb-brass); outline-offset: 2px; }
    @media (hover: hover) and (pointer: fine) {
      .acao:not(:disabled):hover, .fechar:hover { background: var(--gb-surface-high); }
    }
    .rodape { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem; padding: .75rem 1.25rem; border-top: 1px solid var(--gb-line); }
    kbd { font: inherit; font-weight: 600; padding: 0 .25rem; border: 1px solid var(--gb-line); border-radius: 2px; }
  `,
})
export class PainelAcessibilidade {
  protected readonly a11y = inject(AcessibilidadeService);
  protected readonly leitor = inject(LeitorVozService);
  readonly fechar = output<void>();

  protected readonly semSelecao = signal(false);
  protected readonly tamanhos: TamanhoTexto[] = [100, 125, 150, 200];
  protected readonly contrastes: { valor: Contraste; rotulo: string }[] = [
    { valor: 'padrao', rotulo: 'Padrão' },
    { valor: 'alto-claro', rotulo: 'Alto claro' },
    { valor: 'alto-escuro', rotulo: 'Alto escuro' },
  ];
  protected readonly opcoes: { chave: OpcaoLiga; rotulo: string }[] = [
    { chave: 'espacamento', rotulo: 'Espaçamento ampliado' },
    { chave: 'fonteLegivel', rotulo: 'Fonte mais legível' },
    { chave: 'destacarLinks', rotulo: 'Destacar links e foco' },
    { chave: 'cinza', rotulo: 'Tons de cinza' },
    { chave: 'pausarAnimacoes', rotulo: 'Pausar animações' },
  ];
  protected readonly velocidades = [0.8, 1, 1.2, 1.5];

  protected rotuloVelocidade(v: number): string {
    return `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}x`;
  }

  protected lerPagina(): void {
    this.semSelecao.set(false);
    this.leitor.lerPagina();
  }

  protected lerSelecao(): void {
    this.semSelecao.set(!this.leitor.lerSelecao());
  }
}
