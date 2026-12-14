import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, inject, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs';
import { LeitorVozService } from '../../core/acessibilidade/leitor-voz.service';
import { PainelAcessibilidade } from './painel-acessibilidade';

/**
 * Botão flutuante (canto inferior esquerdo) que abre o painel de acessibilidade. Atalho Alt+A
 * (o app não usa Alt+A; nos navegadores ele não abre menu). Fica na casca da loja e do admin.
 * tema="loja" leva o tema da loja (.gb-loja) para o painel, que abre fora deste elemento.
 */
@Component({
  selector: 'gb-acessibilidade',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'atalho($event)' },
  template: `
    <button #botao type="button" class="botao" [class.lendo]="leitor.estado() !== 'parado'"
            [attr.aria-label]="leitor.estado() === 'parado' ? 'Acessibilidade' : 'Acessibilidade (leitura em voz alta ativa)'"
            aria-haspopup="dialog" [attr.aria-expanded]="aberto()" aria-keyshortcuts="Alt+A" title="Acessibilidade (Alt+A)"
            (click)="alternar()">
      <mat-icon aria-hidden="true">accessibility_new</mat-icon>
    </button>
  `,
  styles: `
    :host { position: fixed; left: var(--gb-a11y-esquerda, 1rem); bottom: var(--gb-a11y-base, 1rem); z-index: 35; }
    .botao {
      position: relative; display: grid; place-items: center; width: 48px; height: 48px; padding: 0; border-radius: 50%; cursor: pointer;
      background: var(--gb-surface); color: var(--gb-brass); border: 1px solid var(--gb-muted);
      box-shadow: 0 4px 14px rgb(0 0 0 / .25);
    }
    .botao .mat-icon { width: 28px; height: 28px; font-size: 28px; }
    .botao:focus-visible { outline: 3px solid var(--gb-brass); outline-offset: 3px; }
    .botao.lendo::after {
      content: ''; position: absolute; top: 2px; right: 2px; width: 10px; height: 10px; border-radius: 50%;
      background: var(--gb-brass); border: 2px solid var(--gb-surface);
    }
    @media (hover: hover) and (pointer: fine) { .botao:hover { background: var(--gb-surface-high); } }
    @media print { :host { display: none; } }
  `,
})
export class BotaoAcessibilidade {
  /** 'loja' aplica o tema escuro da loja ao painel; 'admin' usa "Walnut & Paper". */
  readonly tema = input<'loja' | 'admin'>('admin');

  protected readonly leitor = inject(LeitorVozService);
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private readonly botao = viewChild.required<ElementRef<HTMLButtonElement>>('botao');
  protected readonly aberto = signal(false);
  private ref: OverlayRef | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.ref?.dispose());
  }

  protected atalho(evento: KeyboardEvent): void {
    if (!evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.code !== 'KeyA') return;
    // No macOS, Option+A num campo digita "å": não rouba a tecla de quem está escrevendo.
    const alvo = evento.target as HTMLElement | null;
    const editavel = !!alvo?.closest?.('input, textarea, [contenteditable=""], [contenteditable="true"]');
    if (editavel && evento.key.toLowerCase() !== 'a') return;
    evento.preventDefault();
    this.alternar();
  }

  protected alternar(): void {
    if (this.aberto()) this.fechar();
    else this.abrir();
  }

  abrir(): void {
    if (this.ref) return;
    const origem = this.botao().nativeElement;
    const ref = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      panelClass: this.tema() === 'loja' ? ['gb-a11y-overlay', 'gb-loja'] : ['gb-a11y-overlay'],
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      maxHeight: 'calc(100dvh - 5.5rem)',
      positionStrategy: this.overlay.position().flexibleConnectedTo(origem).withFlexibleDimensions(false).withPush(true)
        .withViewportMargin(8)
        .withPositions([
          { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -8 },
          { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 8 },
        ]),
    });
    const painel = ref.attach(new ComponentPortal(PainelAcessibilidade));
    painel.instance.fechar.subscribe(() => this.fechar());
    ref.backdropClick().subscribe(() => this.fechar());
    ref.keydownEvents().pipe(filter((e) => e.key === 'Escape')).subscribe((e) => { e.preventDefault(); this.fechar(); });
    this.ref = ref;
    this.aberto.set(true);
    // Foco no primeiro controle do diálogo (o cdkTrapFocus prende o Tab dali em diante).
    afterNextRender(() => painel.location.nativeElement.querySelector('button')?.focus(), { injector: this.injector });
  }

  fechar(): void {
    if (!this.ref) return;
    this.ref.dispose();
    this.ref = null;
    this.aberto.set(false);
    this.botao().nativeElement.focus();
  }
}
