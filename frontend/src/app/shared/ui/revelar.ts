import { DOCUMENT, DestroyRef, Directive, ElementRef, afterNextRender, inject, input, numberAttribute } from '@angular/core';
import { movimentoReduzido } from '../../core/acessibilidade/acessibilidade.service';

/**
 * Revelar ao rolar (DESIGN.md, seção 9.2), uma vez por elemento.
 *   <h2 gbRevelar>…</h2>                 texto: sobe 24px e aparece
 *   <figure gbRevelar="mascara">…</figure>  foto: máscara de baixo para cima
 *   [atraso]="$index * 80"                  cascata (ms)
 *
 * Com movimento reduzido (sistema ou "Pausar animações"), sem IntersectionObserver ou no servidor, o elemento já nasce visível.
 * Os estilos ficam em loja.scss (.gb-revelar*), para valer em qualquer componente.
 */
@Directive({
  selector: '[gbRevelar]',
  host: { '[style.--gb-atraso.ms]': 'atraso()' },
})
export class Revelar {
  readonly gbRevelar = input<'' | 'texto' | 'mascara'>('');
  readonly atraso = input(0, { transform: numberAttribute });

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const documento = inject(DOCUMENT);
    const janela = documento.defaultView;
    const destroy = inject(DestroyRef);

    afterNextRender(() => {
      const reduzir = movimentoReduzido(documento, true);
      if (reduzir || !janela || !('IntersectionObserver' in janela)) return;
      el.classList.add('gb-revelar', this.gbRevelar() === 'mascara' ? 'gb-revelar-mascara' : 'gb-revelar-texto');
      const observador = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((e) => e.isIntersecting)) {
            el.classList.add('gb-revelado');
            observador.disconnect();
          }
        },
        { threshold: 0.15, rootMargin: '0px 0px -5% 0px' },
      );
      observador.observe(el);
      destroy.onDestroy(() => observador.disconnect());
    });
  }
}
