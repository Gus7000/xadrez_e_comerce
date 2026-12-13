import { ChangeDetectionStrategy, Component, DOCUMENT, effect, inject, signal, untracked } from '@angular/core';
import { AcessibilidadeService } from '../../core/acessibilidade/acessibilidade.service';
import { IntroCena } from './intro-cena';
import { IntroMarca } from './intro-marca';
import { IntroService, ModoIntro } from './intro.service';

/**
 * Casca leve da intro do catálogo. Decide o modo (cena 3D, logo estática ou nada) e só
 * carrega a cena (e, dentro dela, three.js e GSAP) num chunk separado via @defer.
 */
@Component({
  selector: 'app-intro',
  imports: [IntroCena, IntroMarca],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (modo()) {
      @case ('cena') {
        @defer (on immediate) {
          <app-intro-cena (pular)="pular()" (falhou)="mostrarEstatica()" />
        } @placeholder {
          <div class="reserva"></div>
        } @error {
          <div class="estatica"><app-intro-marca /></div>
        }
      }
      @case ('estatica') {
        <div class="estatica"><app-intro-marca /></div>
      }
    }
  `,
  styles: `
    :host { display: block; --topo: 76px; }
    @media (max-width: 640px) { :host { --topo: 68px; } }
    .reserva, .estatica { height: calc(100svh - var(--topo)); background: #000; }
    .estatica { display: grid; place-items: center; animation: aparecer .9s ease both; }
    @keyframes aparecer { from { opacity: 0; } to { opacity: 1; } }
  `,
})
export class Intro {
  private readonly intro = inject(IntroService);
  private readonly janela = inject(DOCUMENT).defaultView;

  protected readonly modo = signal<ModoIntro>(this.intro.modoInicial());

  constructor() {
    if (this.modo() === 'estatica') this.intro.marcarVista();
    // "Pausar animações" ligado com a cena rodando: troca na hora pela logo estática.
    const a11y = inject(AcessibilidadeService);
    effect(() => {
      if (a11y.pausarAnimacoes() && untracked(this.modo) === 'cena') untracked(() => this.mostrarEstatica());
    });
  }

  protected pular(): void {
    this.intro.pular();
    this.janela?.scrollTo({ top: 0, behavior: 'instant' });
    this.modo.set('nenhuma');
  }

  /** WebGL indisponível ou asset com erro: nunca deixa a tela preta, cai para a logo. */
  protected mostrarEstatica(): void {
    this.intro.marcarVista();
    this.janela?.scrollTo({ top: 0, behavior: 'instant' });
    this.modo.set('estatica');
  }
}
