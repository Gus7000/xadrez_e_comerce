import { ChangeDetectionStrategy, Component, input, numberAttribute } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ImagemUrlPipe } from '../../core/imagem-url.pipe';

/**
 * Foto de perfil sempre num círculo perfeito: tamanho fixo, aspect-ratio 1, object-fit: cover e
 * flex-shrink: 0 (antes ela era espremida e ficava oval quando o e-mail ao lado era largo).
 * Recebe o fotoUrl da API ("/imagens/{id}") ou null.
 */
@Component({
  selector: 'gb-avatar',
  imports: [MatIconModule, ImagemUrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--_tam.px]': 'tamanho()' },
  template: `
    @if (fotoUrl() | imagemUrl; as foto) {
      <img [src]="foto" [alt]="descricao()" decoding="async">
    } @else {
      <mat-icon [attr.aria-label]="descricao() || null" [attr.aria-hidden]="descricao() ? null : 'true'">person_outline</mat-icon>
    }
  `,
  styles: `
    :host {
      display: inline-grid; place-items: center; flex: 0 0 auto;
      width: var(--_tam); height: var(--_tam); aspect-ratio: 1; overflow: hidden;
      border-radius: var(--gb-raio-cheio); background: var(--gb-cor-superficie-2); color: var(--gb-cor-texto-2);
    }
    img { width: 100%; height: 100%; aspect-ratio: 1; object-fit: cover; display: block; }
    .mat-icon { width: 60%; height: 60%; font-size: calc(var(--_tam) * .6); line-height: 1; }
  `,
})
export class Avatar {
  readonly fotoUrl = input<string | null | undefined>(null);
  readonly tamanho = input(40, { transform: numberAttribute });
  /** Texto alternativo; vazio quando a foto é decorativa (o nome já está ao lado). */
  readonly descricao = input('');
}
