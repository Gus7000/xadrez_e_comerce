import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { PagamentoResponse } from '../../models/checkout.model';
import { Aviso, Botao } from '../../shared/ui';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Segundos restantes → "mm:ss" (ou "h:mm:ss"). */
export function formatarRestante(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${String(m).padStart(2, '0')}:${ss}`;
}

/**
 * Cobrança Pix real (Mercado Pago): QR Code, código copia-e-cola, contagem até o vencimento e,
 * vencido, "Gerar novo Pix". O status pago chega pelo acompanhamento do pedido (polling).
 */
@Component({
  selector: 'app-pix-cobranca',
  imports: [MatIconModule, Aviso, Botao],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let pg = pagamento();
    @if (valorDemo(); as v) {
      <gb-aviso tipo="aviso">Ambiente de demonstração: este Pix cobra {{ v }}.</gb-aviso>
    }
    @if (expirado()) {
      <div class="pix-expirado" role="status">
        <p><strong>Pix expirado.</strong> O prazo deste código acabou e ele não aceita mais pagamento.</p>
        <button gbBotao type="button" [carregando]="gerando()" (click)="gerarNovo.emit()">
          <mat-icon>qr_code_2</mat-icon> Gerar novo Pix
        </button>
      </div>
    } @else {
      <div class="pix">
        @if (pg.pixQrBase64) {
          <img class="qr" [src]="'data:image/png;base64,' + pg.pixQrBase64"
               [alt]="'QR Code do Pix do pedido nº ' + pg.pedidoId + '. Escaneie com o aplicativo do seu banco.'"
               width="220" height="220">
        }
        @if (pg.pixCopiaCola; as codigo) {
          <span class="gb-rotulo" id="rotulo-pix-codigo">Pix copia e cola</span>
          <code class="codigo" aria-labelledby="rotulo-pix-codigo">{{ codigo }}</code>
          <button gbBotao variante="secundario" tamanho="p" type="button" (click)="copiar(codigo)">
            <mat-icon>content_copy</mat-icon> Copiar código Pix
          </button>
        }
        <p class="gb-pequeno aviso-copia" aria-live="polite">{{ copiado() ? 'Código Pix copiado.' : '' }}</p>
        @if (restante(); as r) {
          <p class="gb-pequeno">Este Pix vence em <strong><time [attr.datetime]="pg.pixExpiraEm">{{ r }}</time></strong>.
            A página atualiza sozinha quando o pagamento for aprovado.</p>
        }
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--gb-esp-2); }
    .pix, .pix-expirado { display: grid; gap: var(--gb-esp-2); justify-items: start; }
    .pix-expirado p { margin: 0; }
    .qr { width: 220px; height: 220px; max-width: 100%; image-rendering: pixelated; background: #fff;
      border: 1px solid var(--gb-cor-linha, #D2C4BB); border-radius: var(--gb-raio-1); }
    .codigo { max-width: 100%; overflow-wrap: anywhere; user-select: all; padding: var(--gb-esp-2);
      background: var(--gb-cor-superficie-2); border-radius: var(--gb-raio-1); font-size: var(--gb-fs-pequeno); }
    .aviso-copia { margin: 0; min-height: 1.2em; }
  `,
})
export class PixCobranca {
  readonly pagamento = input.required<PagamentoResponse>();
  /** Total do pedido, para o aviso de demonstração. */
  readonly total = input.required<number>();
  readonly gerando = input(false);
  readonly gerarNovo = output<void>();

  readonly agora = signal(Date.now());
  readonly copiado = signal(false);

  private readonly expiraEm = computed(() => {
    const iso = this.pagamento().pixExpiraEm;
    const t = iso ? Date.parse(iso) : NaN;
    return Number.isNaN(t) ? null : t;
  });

  readonly expirado = computed(() => {
    const exp = this.expiraEm();
    return !!this.pagamento().pixExpirado || (exp !== null && this.agora() >= exp);
  });

  readonly restante = computed(() => {
    const exp = this.expiraEm();
    return exp === null ? null : formatarRestante((exp - this.agora()) / 1000);
  });

  readonly valorDemo = computed(() => {
    const cobrado = this.pagamento().valorCobrado;
    return cobrado != null && cobrado < this.total() ? BRL.format(cobrado) : null;
  });

  constructor() {
    const relogio = setInterval(() => this.agora.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(relogio));
  }

  copiar(codigo: string): void {
    void navigator.clipboard?.writeText(codigo).then(() => {
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 4000);
    });
  }
}
