import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, forwardRef, input, signal, viewChildren } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

export const NOTAS = [1, 2, 3, 4, 5] as const;

/** Rótulo de cada nota no modo entrada (lido pelo leitor de tela e mostrado ao lado das estrelas). */
export const ROTULO_NOTA: Record<number, string> = { 1: 'Ruim', 2: 'Regular', 3: 'Bom', 4: 'Muito bom', 5: 'Excelente' };

/** "4,5 de 5 estrelas" (vírgula decimal, arredondado para meia estrela). */
export function rotuloEstrelas(valor: number | null | undefined): string {
  // Sem média (nenhuma avaliação): não anuncia "0 de 5", que pareceria uma nota zero.
  if (valor == null || Number.isNaN(valor)) return 'Sem avaliações';
  const nota = arredondarMeia(valor);
  return `${nota.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de 5 estrelas`;
}

export function arredondarMeia(valor: number | null | undefined): number {
  if (valor == null || Number.isNaN(valor)) return 0;
  return Math.min(5, Math.max(0, Math.round(valor * 2) / 2));
}

let sequencia = 0;

/**
 * Estrelas de avaliação (DESIGN.md: latão --gb-cor-acento; vazias em --gb-cor-linha-forte).
 * - exibição (padrão): `<gb-estrelas [valor]="4.5" />`, aceita meia estrela, role="img" com aria-label.
 * - entrada: `<gb-estrelas modo="entrada" formControlName="nota" rotuloId="id-do-rotulo" />`,
 *   grupo de rádios nativos (role="radiogroup"), setas/Home/End do teclado, foco visível e
 *   rótulo por nota ("4 estrelas: Muito bom"). Só ícone + CSS, sem biblioteca.
 * Na área admin (fora de .gb-loja) usa os tokens equivalentes do "Walnut & Paper".
 */
@Component({
  selector: 'gb-estrelas',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => Estrelas), multi: true }],
  host: { '[class]': '"gb-estrelas-" + tamanho()' },
  template: `
    @if (modo() === 'entrada') {
      <div class="grupo" role="radiogroup" [attr.aria-labelledby]="rotuloId()" [attr.aria-label]="rotuloId() ? null : 'Nota'"
           [attr.aria-describedby]="descricaoId()" [attr.aria-invalid]="invalido() || null" [attr.aria-required]="true"
           (mouseleave)="previa.set(null)">
        @for (n of notas; track n) {
          <label class="estrela opcao" [class.cheia]="n <= destaque()" (mouseenter)="previa.set(n)">
            <input #radio type="radio" class="gb-sr-only" [name]="nome" [value]="n" [checked]="selecionada() === n"
                   [disabled]="desabilitado()" (change)="escolher(n)" (keydown)="teclado($event, n)" (blur)="tocou()">
            <mat-icon aria-hidden="true">star</mat-icon>
            <span class="gb-sr-only">{{ n }} {{ n === 1 ? 'estrela' : 'estrelas' }}: {{ rotuloNota[n] }}</span>
          </label>
        }
        <span class="legenda" aria-hidden="true">{{ destaque() ? rotuloNota[destaque()] : '' }}</span>
      </div>
    } @else {
      <span class="grupo" role="img" [attr.aria-label]="rotulo()">
        @for (estado of estados(); track $index) {
          <span class="estrela" [class]="estado" aria-hidden="true">
            <mat-icon class="base">star</mat-icon>
            <mat-icon class="preenchida">star</mat-icon>
          </span>
        }
      </span>
    }
  `,
  styles: `
    :host {
      --_cheia: var(--gb-cor-acento, var(--gb-brass));
      --_vazia: var(--gb-cor-linha-forte, var(--gb-muted));
      --_tam: 20px;
      display: inline-flex; vertical-align: middle; line-height: 1;
    }
    :host(.gb-estrelas-p) { --_tam: 16px; }
    :host(.gb-estrelas-g) { --_tam: 28px; }
    .grupo { display: inline-flex; align-items: center; }
    .estrela { position: relative; display: inline-grid; place-items: center; width: var(--_tam); height: var(--_tam); }
    .estrela .mat-icon { width: var(--_tam); height: var(--_tam); font-size: var(--_tam); line-height: 1; }
    /* exibição: base vazia + preenchida recortada (meia estrela = metade da largura) */
    .base { color: var(--_vazia); }
    .preenchida { position: absolute; inset: 0; color: var(--_cheia); clip-path: inset(0 100% 0 0); }
    .cheia .preenchida { clip-path: none; }
    .meia .preenchida { clip-path: inset(0 50% 0 0); }

    /* entrada: alvo de 48px (DESIGN.md, rádio), foco visível no padrão da loja */
    .opcao { width: 48px; height: 48px; cursor: pointer; color: var(--_vazia); border-radius: var(--gb-raio-1, 2px);
      transition: color var(--gb-dur-1, 150ms) var(--gb-curva-suave, ease); }
    .opcao .mat-icon { width: 32px; height: 32px; font-size: 32px; }
    .opcao.cheia { color: var(--_cheia); }
    .opcao:has(input:focus-visible) { outline: 2px solid var(--_cheia); outline-offset: 3px; }
    .opcao:has(input:disabled) { cursor: not-allowed; opacity: .6; }
    .legenda { min-width: 6.5em; margin-left: var(--gb-esp-3, 12px); color: var(--gb-cor-texto-2, var(--gb-ink-2, inherit));
      font-size: var(--gb-fs-pequeno, .875rem); }
    @media (prefers-reduced-motion: reduce) { .opcao { transition: none; } }
  `,
})
export class Estrelas implements ControlValueAccessor {
  readonly modo = input<'exibicao' | 'entrada'>('exibicao');
  /** Exibição: média (0 a 5); arredonda para meia estrela. */
  readonly valor = input<number | null | undefined>(null);
  readonly tamanho = input<'p' | 'm' | 'g'>('m');
  /** Entrada: id do elemento que rotula o grupo (aria-labelledby). */
  readonly rotuloId = input<string | null>(null);
  /** Entrada: id da mensagem de erro/ajuda (aria-describedby). */
  readonly descricaoId = input<string | null>(null);
  readonly invalido = input(false, { transform: booleanAttribute });

  protected readonly notas = NOTAS;
  protected readonly rotuloNota = ROTULO_NOTA;
  protected readonly nome = `gb-estrelas-${++sequencia}`;
  protected readonly selecionada = signal<number | null>(null);
  protected readonly previa = signal<number | null>(null);
  protected readonly desabilitado = signal(false);
  protected readonly destaque = computed(() => this.previa() ?? this.selecionada() ?? 0);
  private readonly radios = viewChildren<ElementRef<HTMLInputElement>>('radio');

  protected readonly rotulo = computed(() => rotuloEstrelas(this.valor()));
  protected readonly estados = computed(() => {
    const nota = arredondarMeia(this.valor());
    return NOTAS.map((n) => (nota >= n ? 'cheia' : nota >= n - 0.5 ? 'meia' : 'vazia'));
  });

  private aoMudar: (valor: number | null) => void = () => {};
  private aoTocar: () => void = () => {};

  protected escolher(n: number): void {
    if (this.desabilitado()) return;
    this.selecionada.set(n);
    this.aoMudar(n);
  }

  /** Setas mudam a nota (com volta), Home/End vão para 1/5; o foco acompanha a nota escolhida. */
  protected teclado(evento: KeyboardEvent, atual: number): void {
    const base = this.selecionada() ?? atual;
    const proxima = ({
      ArrowRight: base === 5 ? 1 : base + 1, ArrowUp: base === 5 ? 1 : base + 1,
      ArrowLeft: base === 1 ? 5 : base - 1, ArrowDown: base === 1 ? 5 : base - 1,
      Home: 1, End: 5,
    } as Record<string, number>)[evento.key];
    if (!proxima) return;
    evento.preventDefault();
    this.escolher(proxima);
    this.radios()[proxima - 1]?.nativeElement.focus();
  }

  protected tocou(): void {
    this.aoTocar();
  }

  writeValue(valor: number | null): void {
    this.selecionada.set(valor ?? null);
  }

  registerOnChange(fn: (valor: number | null) => void): void {
    this.aoMudar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitado.set(desabilitado);
  }
}
