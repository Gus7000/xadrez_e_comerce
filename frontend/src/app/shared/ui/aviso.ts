import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type TipoAviso = 'erro' | 'sucesso' | 'aviso' | 'info';

const ICONES: Record<TipoAviso, string> = { erro: 'error_outline', sucesso: 'check_circle_outline', aviso: 'warning_amber', info: 'info_outline' };

/** Mensagem em bloco (DESIGN.md, seção 10). Erro usa role="alert"; os outros, role="status". */
@Component({
  selector: 'gb-aviso',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"gb-aviso-" + tipo()', '[attr.role]': "tipo() === 'erro' ? 'alert' : 'status'" },
  template: `
    <mat-icon aria-hidden="true">{{ icone() }}</mat-icon>
    <div class="texto">
      @if (titulo()) { <strong>{{ titulo() }}</strong> }
      <span class="corpo"><ng-content /></span>
    </div>
  `,
  styles: `
    :host {
      --_cor: var(--gb-cor-info);
      display: flex; gap: var(--gb-esp-3); align-items: flex-start; padding: var(--gb-esp-4) var(--gb-esp-5);
      border-left: 2px solid var(--_cor); background: var(--gb-cor-superficie); color: var(--gb-cor-texto);
      font-size: var(--gb-fs-pequeno); line-height: 1.5;
    }
    :host(.gb-aviso-erro) { --_cor: var(--gb-cor-erro); }
    :host(.gb-aviso-sucesso) { --_cor: var(--gb-cor-sucesso); }
    :host(.gb-aviso-aviso) { --_cor: var(--gb-cor-aviso); }
    .mat-icon { flex: none; width: 20px; height: 20px; font-size: 20px; color: var(--_cor); }
    .texto { display: grid; gap: 2px; }
    strong { font-weight: 600; }
    :host(.gb-aviso-erro) strong { color: var(--gb-cor-erro); }
  `,
})
export class Aviso {
  readonly tipo = input<TipoAviso>('info');
  readonly titulo = input<string | null>(null);
  protected readonly icone = computed(() => ICONES[this.tipo()]);
}
