import { DestroyRef, Directive, ElementRef, Injectable, inject, signal } from '@angular/core';

/**
 * Qual elemento está "sob" o header transparente. A página que tem um herói (o catálogo, com a
 * intro e a seção editorial) marca o contêiner com [gbHeroi]; nas outras vale o sentinela do topo.
 */
@Injectable({ providedIn: 'root' })
export class TopoService {
  readonly heroi = signal<HTMLElement | null>(null);
}

/** Marca o herói da página: o header fica transparente enquanto ele estiver sob o header. */
@Directive({ selector: '[gbHeroi]' })
export class Heroi {
  constructor() {
    const topo = inject(TopoService);
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    topo.heroi.set(el);
    inject(DestroyRef).onDestroy(() => {
      if (topo.heroi() === el) topo.heroi.set(null);
    });
  }
}

/**
 * rootMargin da faixa de 2px logo abaixo do header. O alvo "está sob o header" enquanto
 * cruza essa faixa (o header fica no fluxo, então o herói começa em y = altura do header).
 */
export function margemFaixaDoTopo(alturaTopo: number, alturaJanela: number): string {
  const abaixo = Math.max(0, alturaJanela - alturaTopo - 2);
  return `-${alturaTopo}px 0px -${abaixo}px 0px`;
}
