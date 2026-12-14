import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';

export type VarianteBotao = 'primario' | 'secundario' | 'texto';
export type TamanhoBotao = 'm' | 'p';

/**
 * Botão do padrão da loja (DESIGN.md, seção 5). Fica no elemento nativo para manter foco,
 * teclado e semântica de <button>/<a>:
 *
 *   <button gbBotao type="submit">Adicionar ao carrinho</button>
 *   <a gbBotao variante="secundario" routerLink="/catalogo">Ver a coleção</a>
 *   <button gbBotao variante="texto" somenteIcone aria-label="Fechar"><mat-icon>close</mat-icon></button>
 *
 * Único estilo de botão permitido na área do cliente.
 */
@Component({
  selector: 'button[gbBotao], a[gbBotao]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'gb-botao',
    '[class.gb-botao-primario]': "variante() === 'primario'",
    '[class.gb-botao-secundario]': "variante() === 'secundario'",
    '[class.gb-botao-texto]': "variante() === 'texto'",
    '[class.gb-botao-p]': "tamanho() === 'p'",
    '[class.gb-botao-icone]': 'somenteIcone()',
    '[class.gb-botao-carregando]': 'carregando()',
    '[attr.aria-busy]': 'carregando() || null',
    // <button> usa o [disabled] nativo; carregando = aria-disabled (continua focável) + clique bloqueado.
    // <a> não tem disabled: aria-disabled + sai da ordem do Tab.
    '[attr.aria-disabled]': 'inativo() || null',
    '[attr.tabindex]': 'ehLink && inativo() ? -1 : null',
  },
  template: `
    @if (carregando()) {
      <span class="gb-botao-spinner" aria-hidden="true"></span>
    }
    <span class="gb-botao-conteudo"><ng-content /></span>
  `,
  styles: `
    :host {
      --_altura: 48px;
      --_pad: 0 24px;
      --_fs: .8125rem;
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--gb-esp-2);
      min-height: var(--_altura);
      padding: var(--_pad);
      box-sizing: border-box;
      border: 1px solid transparent;
      border-radius: var(--gb-raio-1);
      background: transparent;
      color: var(--gb-cor-acento);
      font: 600 var(--_fs) / 1.2 var(--gb-fonte-sans);
      letter-spacing: var(--gb-ls-rotulo);
      text-transform: uppercase;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      transition: background-color var(--gb-dur-2) var(--gb-curva-suave), color var(--gb-dur-2) var(--gb-curva-suave),
        border-color var(--gb-dur-2) var(--gb-curva-suave), transform var(--gb-dur-1) ease;
    }
    :host(.gb-botao-p) { --_altura: 36px; --_pad: 0 16px; --_fs: .75rem; }
    :host(.gb-botao-icone) { width: var(--_altura); padding: 0; }
    .gb-botao-conteudo { display: inline-flex; align-items: center; gap: inherit; }
    :host ::ng-deep .mat-icon { width: 20px; height: 20px; font-size: 20px; transition: transform var(--gb-dur-2) var(--gb-curva-suave); }
    :host(.gb-botao-p) ::ng-deep .mat-icon { width: 18px; height: 18px; font-size: 18px; }
    :host(.gb-botao-icone) ::ng-deep .mat-icon { width: 24px; height: 24px; font-size: 24px; }

    :host(.gb-botao-primario) { background: var(--gb-cor-acento); color: var(--gb-cor-sobre-acento); }
    :host(.gb-botao-secundario) { border-color: var(--gb-cor-acento); }
    :host(.gb-botao-texto) { padding-inline: 0; min-width: 0; }
    :host(.gb-botao-texto.gb-botao-icone) { padding: 0; color: var(--gb-cor-texto); }
    /* filete do link de texto, cresce da esquerda no hover */
    :host(.gb-botao-texto:not(.gb-botao-icone))::after {
      content: ''; position: absolute; left: 0; right: 0; bottom: 10px; height: 1px;
      background: currentColor; transform-origin: left; transform: scaleX(.35);
      transition: transform var(--gb-dur-3) var(--gb-curva-saida);
    }
    :host(.gb-botao-p.gb-botao-texto:not(.gb-botao-icone))::after { bottom: 6px; }

    @media (hover: hover) and (pointer: fine) {
      :host(.gb-botao-primario:hover) { background: var(--gb-cor-acento-2); }
      :host(.gb-botao-secundario:hover) { background: var(--gb-cor-acento-08); }
      :host(.gb-botao-texto:hover)::after { transform: scaleX(1); }
      :host(.gb-botao-texto.gb-botao-icone:hover) { color: var(--gb-cor-acento); }
      :host(:hover) ::ng-deep .mat-icon.gb-seta { transform: translateX(4px); }
    }
    :host(:focus-visible) { outline: 2px solid var(--gb-cor-acento); outline-offset: 3px; }
    :host(:active:not([disabled]):not([aria-disabled='true'])) { transform: translateY(1px); }

    :host([disabled]), :host([aria-disabled='true']) { cursor: not-allowed; }
    :host(.gb-botao-primario[disabled]:not(.gb-botao-carregando)),
    :host(.gb-botao-primario[aria-disabled='true']:not(.gb-botao-carregando)) {
      background: var(--gb-cor-superficie-2); color: var(--gb-cor-texto-3);
    }
    :host(.gb-botao-secundario[disabled]:not(.gb-botao-carregando)),
    :host(.gb-botao-secundario[aria-disabled='true']:not(.gb-botao-carregando)) {
      border-color: var(--gb-cor-linha); color: var(--gb-cor-texto-3);
    }
    :host(.gb-botao-texto[disabled]:not(.gb-botao-carregando)),
    :host(.gb-botao-texto[aria-disabled='true']:not(.gb-botao-carregando)) { color: var(--gb-cor-texto-3); }

    /* carregando: spinner no lugar do ícone, texto mantido, largura estável */
    :host(.gb-botao-carregando) { cursor: progress; }
    :host(.gb-botao-carregando) ::ng-deep .mat-icon { display: none; }
    :host(.gb-botao-carregando.gb-botao-icone) .gb-botao-conteudo { display: none; }
    .gb-botao-spinner {
      width: 16px; height: 16px; flex: none; box-sizing: border-box;
      border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%;
      animation: gb-girar .8s linear infinite;
    }
    @keyframes gb-girar { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) {
      .gb-botao-spinner { animation-duration: 2.4s; }
    }
  `,
})
export class Botao {
  readonly variante = input<VarianteBotao>('primario');
  readonly tamanho = input<TamanhoBotao>('m');
  readonly somenteIcone = input(false, { transform: booleanAttribute });
  readonly carregando = input(false, { transform: booleanAttribute });
  /** Só para <a gbBotao>. Em <button>, use o `disabled` nativo. */
  readonly desabilitado = input(false, { transform: booleanAttribute });

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly ehLink = this.el.tagName === 'A';
  protected readonly inativo = computed(() => this.carregando() || this.desabilitado());

  constructor() {
    // Captura no próprio elemento: roda antes do (click) de quem usa o botão (e do routerLink),
    // então carregando/desabilitado bloqueia de verdade.
    const bloquear = (evento: Event) => {
      if (this.inativo()) {
        evento.preventDefault();
        evento.stopImmediatePropagation();
      }
    };
    this.el.addEventListener('click', bloquear, { capture: true });
    inject(DestroyRef).onDestroy(() => this.el.removeEventListener('click', bloquear, { capture: true }));
  }
}
