import { DOCUMENT, Injectable, inject } from '@angular/core';

/** O que a intro mostra ao abrir o catálogo. */
export type ModoIntro = 'cena' | 'estatica' | 'nenhuma';

/** Chave da sessionStorage que marca a intro como já vista nesta sessão. */
export const CHAVE_INTRO_VISTA = 'gambito.intro.vista';

/**
 * Controla quando a intro 3D aparece: uma vez por sessão (sessionStorage), com a logo
 * estática no lugar da cena para quem pede movimento reduzido.
 */
@Injectable({ providedIn: 'root' })
export class IntroService {
  private readonly janela = inject(DOCUMENT).defaultView;

  jaVista(): boolean {
    try {
      return this.janela?.sessionStorage.getItem(CHAVE_INTRO_VISTA) === '1';
    } catch {
      return false; // storage bloqueado: mostra a intro, sem quebrar a página
    }
  }

  marcarVista(): void {
    try {
      this.janela?.sessionStorage.setItem(CHAVE_INTRO_VISTA, '1');
    } catch {
      /* storage bloqueado: nada a gravar */
    }
  }

  /** "Pular intro": conta como vista para o resto da sessão. */
  pular(): void {
    this.marcarVista();
  }

  reduzMovimento(): boolean {
    return this.janela?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  modoInicial(): ModoIntro {
    if (this.jaVista()) return 'nenhuma';
    if (this.reduzMovimento()) return 'estatica';
    return 'cena';
  }
}
