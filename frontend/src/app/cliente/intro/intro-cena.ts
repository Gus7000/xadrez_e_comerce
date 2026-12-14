import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { CenaIntro, RetanguloSlot } from './cena/intro-engine';
import { IntroMarca } from './intro-marca';
import { IntroService } from './intro.service';

/** Distância de scroll em que a cena fica presa (em alturas de viewport). */
const PERCURSO_VH = 400;
/** Sem resposta da rede/GPU nesse tempo, cai para a logo estática. */
const LIMITE_CARGA_MS = 15000;
const CROSSFADE_MS = 400;

const faixa = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/**
 * Cena 3D da intro, controlada pelo scroll. Fica num chunk @defer; three.js, GSAP e
 * ScrollTrigger entram por import() dinâmico só quando ela é criada.
 *
 * Render sob demanda: um quadro por atualização do scroll, nenhum rAF ocioso. Pausa quando
 * a aba fica oculta ou o palco sai da tela.
 */
@Component({
  selector: 'app-intro-cena',
  imports: [IntroMarca],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="trilho" #trilho [style.--percurso]="percurso">
      <div class="palco" #palco [class.pronta]="pronta()" [class.fim]="fim()">
        <canvas #canvas aria-hidden="true"></canvas>
        <div class="grao" aria-hidden="true"></div>
        <div class="vinheta" aria-hidden="true"></div>

        <div class="letreiro"><app-intro-marca #marca [peao]="fim()" /></div>

        <p class="dica" #dica aria-hidden="true">
          Role para começar
          <span class="seta"></span>
        </p>

        <div class="carga" role="progressbar" aria-label="Carregando a intro" aria-valuemin="0" aria-valuemax="100" #carga>
          <span #barra></span>
        </div>

        @if (!fim()) {
          <button type="button" class="pular" (click)="pular.emit()">Pular intro</button>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; --topo: 76px; }
    @media (max-width: 640px) { :host { --topo: 68px; } }

    .trilho { position: relative; height: calc(100svh - var(--topo) + var(--percurso)); background: #000; }
    .trilho.concluida { height: auto; }
    .palco { position: sticky; top: var(--topo); height: calc(100svh - var(--topo)); overflow: hidden; background: #000; isolation: isolate; }
    .trilho.concluida .palco { position: relative; top: 0; }

    canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; transition: opacity ${CROSSFADE_MS}ms ease; }
    .fim canvas { opacity: 0; }

    /* Grão de filme e vinheta em CSS (nenhum pós-processamento WebGL). */
    .grao { position: absolute; inset: -50%; pointer-events: none; opacity: .07; mix-blend-mode: screen;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23g)'/%3E%3C/svg%3E");
      animation: grao .5s steps(5) infinite; will-change: transform; }
    .palco.pausada .grao, .fim .grao { animation-play-state: paused; }
    .fim .grao { opacity: 0; transition: opacity ${CROSSFADE_MS}ms ease; }
    .sem-transicao ::ng-deep * { transition: none !important; }
    @keyframes grao {
      0% { transform: translate(0, 0); } 20% { transform: translate(-7%, 4%); } 40% { transform: translate(5%, -6%); }
      60% { transform: translate(-3%, -9%); } 80% { transform: translate(8%, 6%); } 100% { transform: translate(0, 0); }
    }
    .vinheta { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 48%, transparent 42%, rgba(0, 0, 0, .55) 78%, rgba(0, 0, 0, .9) 100%); }

    .palco:not(.pronta):not(.fim) .letreiro { visibility: hidden; }
    .letreiro { position: absolute; inset: 0; display: grid; place-items: center; padding-bottom: 4svh; pointer-events: none; }

    .dica { position: absolute; left: 50%; bottom: 9svh; transform: translateX(-50%); margin: 0; display: flex; flex-direction: column; align-items: center; gap: 14px;
      color: var(--gb-on-walnut-muted, #b9ad94); font-size: .6875rem; font-weight: 600; letter-spacing: .32em; text-transform: uppercase; padding-left: .32em;
      opacity: 0; transition: opacity .6s ease; pointer-events: none; }
    .pronta .dica { opacity: 1; }
    .seta { width: 1px; height: 34px; background: linear-gradient(var(--gb-brass, #e7c365), transparent); animation: pulso 1.8s ease-in-out infinite; }
    .palco.pausada .seta, .palco.passou-dica .seta { animation-play-state: paused; }
    @keyframes pulso { 0%, 100% { transform: translateY(-4px); opacity: .35; } 50% { transform: translateY(6px); opacity: 1; } }

    .carga { position: absolute; left: 0; right: 0; top: 0; height: 2px; background: rgba(231, 195, 101, .12); transition: opacity .5s ease; }
    .carga span { display: block; height: 100%; background: var(--gb-brass, #e7c365); transform-origin: left; transform: scaleX(0); transition: transform .25s ease; }
    .pronta .carga { opacity: 0; }

    .pular { position: absolute; right: 24px; bottom: 24px; z-index: 2; padding: 9px 16px; border: 1px solid rgba(231, 195, 101, .45); border-radius: 999px;
      background: rgba(0, 0, 0, .45); color: var(--gb-brass, #e7c365); font: 600 .6875rem/1 var(--gb-sans); letter-spacing: .18em; text-transform: uppercase; cursor: pointer; }
    .pular:hover { background: rgba(231, 195, 101, .12); }
    .pular:focus-visible { outline: 2px solid var(--gb-brass, #e7c365); outline-offset: 3px; }
    @media (max-width: 640px) { .pular { right: 16px; bottom: 16px; } }
  `,
})
export class IntroCena {
  readonly pular = output<void>();
  readonly falhou = output<void>();

  protected readonly percurso = `${PERCURSO_VH}vh`;
  protected readonly pronta = signal(false);
  protected readonly fim = signal(false);

  private readonly trilho = viewChild.required<ElementRef<HTMLElement>>('trilho');
  private readonly palco = viewChild.required<ElementRef<HTMLElement>>('palco');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly marca = viewChild.required<IntroMarca, ElementRef<HTMLElement>>('marca', { read: ElementRef });
  private readonly dica = viewChild.required<ElementRef<HTMLElement>>('dica');
  private readonly carga = viewChild.required<ElementRef<HTMLElement>>('carga');
  private readonly barra = viewChild.required<ElementRef<HTMLElement>>('barra');

  private readonly intro = inject(IntroService);
  private readonly doc = inject(DOCUMENT);
  private readonly janela = this.doc.defaultView!;

  private cena: CenaIntro | null = null;
  /** Encerrada: destruída, concluída ou caiu no fallback. Nada mais deve renderizar. */
  private encerrada = false;
  private concluida = false;
  private visivel = true;
  private pendente: number | null = null;
  private overflowAnterior = '';
  private readonly limpezas: Array<() => void> = [];

  constructor() {
    afterNextRender(() => void this.iniciar());
    inject(DestroyRef).onDestroy(() => this.encerrar());
  }

  // ---------------------------------------------------------------- carga
  private async iniciar(): Promise<void> {
    this.travarScroll(true);
    this.janela.scrollTo({ top: 0, behavior: 'instant' });
    const limite = this.janela.setTimeout(() => this.cair(new Error('tempo de carga esgotado')), LIMITE_CARGA_MS);
    this.limpezas.push(() => this.janela.clearTimeout(limite));

    try {
      const [{ criarCenaIntro }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import('./cena/intro-engine'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (this.encerrada) return;
      this.progressoCarga(0.08);

      const mobile = this.janela.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
      const canvas = this.canvas().nativeElement;
      canvas.addEventListener('webglcontextlost', this.aoPerderContexto);
      this.limpezas.push(() => canvas.removeEventListener('webglcontextlost', this.aoPerderContexto));

      const cena = await criarCenaIntro(canvas, {
        base: new URL('intro/', this.doc.baseURI).href,
        mobile,
        aoCarregar: (f) => this.progressoCarga(0.08 + 0.92 * f),
      });
      if (this.encerrada) {
        cena.descartar();
        return;
      }
      this.cena = cena;
      this.janela.clearTimeout(limite);

      this.observarPalco();
      this.ligarScroll(gsap, ScrollTrigger);
      this.travarScroll(false);
      this.pronta.set(true);
    } catch (erro) {
      this.cair(erro);
    }
  }

  private progressoCarga(f: number): void {
    this.barra().nativeElement.style.transform = `scaleX(${f})`;
    this.carga().nativeElement.setAttribute('aria-valuenow', String(Math.round(f * 100)));
  }

  // ---------------------------------------------------------------- scroll
  private ligarScroll(gsap: typeof import('gsap').gsap, ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger): void {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const palco = this.palco().nativeElement;
    const estado = { p: 0 };

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: this.trilho().nativeElement,
        // Começa quando o trilho encosta logo abaixo do cabeçalho fixo.
        start: () => `top ${parseFloat(getComputedStyle(palco).top) || 0}px`,
        end: 'bottom bottom',
        scrub: 1,
        invalidateOnRefresh: true,
        // A conclusão é decidida pela posição do scroll, não pela timeline (que anda ~1 s atrás
        // por causa do scrub): passou do fim, conclui na hora.
        onLeave: () => this.concluir(),
      },
    });
    // Parou exatamente no fim: conclui quando a cena alcança o scroll.
    const naPosicaoFinal = () => (tl.scrollTrigger?.progress ?? 0) >= 0.999;
    tl.to(estado, {
      p: 1,
      ease: 'none',
      duration: 1,
      onUpdate: () => {
        this.aplicar(estado.p);
        if (estado.p >= 0.999 && naPosicaoFinal()) this.concluir();
      },
    });
    this.limpezas.push(() => {
      tl.scrollTrigger?.kill();
      tl.kill();
    });

    this.aplicar(0);
  }

  private aplicar(p: number): void {
    if (this.encerrada || this.concluida) return;
    this.atualizarTextos(p);
    if (this.visivel) this.cena?.definirProgresso(p);
    else this.pendente = p;
  }

  /** Textos HTML sobre o canvas: "role para começar" some; GAMB / TO / STORE entram no fim. */
  private atualizarTextos(p: number): void {
    const marca = this.marca().nativeElement;
    const esq = marca.querySelector<HTMLElement>('.esq');
    const dir = marca.querySelector<HTMLElement>('.dir');
    const store = marca.querySelector<HTMLElement>('.store');
    const dica = this.dica().nativeElement;

    const d = faixa(p, 0, 0.06);
    dica.style.opacity = String(1 - d);
    this.palco().nativeElement.classList.toggle('passou-dica', d >= 1);

    const l = faixa(p, 0.86, 0.97);
    const s = faixa(p, 0.92, 1);
    if (esq && dir) {
      esq.style.opacity = dir.style.opacity = String(l);
      esq.style.transform = `translateX(${-(1 - l) * 0.18}em)`;
      dir.style.transform = `translateX(${(1 - l) * 0.18}em)`;
    }
    if (store) {
      store.style.opacity = String(s);
      store.style.transform = `translateY(${(1 - s) * 0.6}em)`;
    }
  }

  /**
   * Fim do percurso: solta o pin preservando exatamente o que está na tela, troca o canvas pela
   * logo SVG (crossfade só se o palco estiver à vista) e libera a GPU num momento ocioso.
   */
  private concluir(): void {
    if (this.concluida || this.encerrada) return;
    this.concluida = true;
    this.intro.marcarVista();

    const raiz = this.doc.documentElement;
    const trilho = this.trilho().nativeElement;
    const palco = this.palco().nativeElement;
    const canvas = this.canvas().nativeElement;
    const topo = parseFloat(getComputedStyle(palco).top) || 0;

    // Para timeline, ScrollTrigger e observers antes de mexer no layout.
    for (const limpar of this.limpezas.splice(0)) limpar();

    // Recolhe o trilho e compensa no mesmo frame. Sem scroll anchoring (o navegador também
    // compensaria, e a soma das duas correções devolvia o usuário para cima) e sem smooth.
    const ancoragem = raiz.style.overflowAnchor;
    const comportamento = raiz.style.scrollBehavior;
    raiz.style.overflowAnchor = 'none';
    raiz.style.scrollBehavior = 'auto';
    const y = this.janela.scrollY;
    const antes = trilho.offsetHeight;
    trilho.classList.add('concluida');
    const removida = antes - trilho.offsetHeight;
    this.janela.scrollTo({ top: Math.max(0, y - removida), behavior: 'instant' });
    this.janela.requestAnimationFrame(() => {
      raiz.style.overflowAnchor = ancoragem;
      raiz.style.scrollBehavior = comportamento;
    });

    const r = palco.getBoundingClientRect();
    const aVista = r.bottom > topo + 1 && r.top < this.janela.innerHeight;
    if (aVista) {
      // Rolagem rápida: a cena pode estar atrasada; fecha no quadro final antes do crossfade.
      this.cena?.definirProgresso(1);
    } else {
      // Usuário já está abaixo da logo: troca fora da vista, sem transição.
      canvas.style.transition = 'none';
      palco.classList.add('sem-transicao');
    }
    this.atualizarTextosFinais();
    this.fim.set(true);
    this.agendarLiberacao(aVista ? CROSSFADE_MS + 50 : 0);
  }

  /** Dispose do WebGL fora do frame da troca: depois do crossfade, num momento ocioso. */
  private agendarLiberacao(atraso: number): void {
    const janela = this.janela;
    let ocioso: number | undefined;
    const t = janela.setTimeout(() => {
      if (typeof janela.requestIdleCallback === 'function') {
        ocioso = janela.requestIdleCallback(() => this.liberarCena(), { timeout: 1500 });
      } else {
        ocioso = janela.setTimeout(() => this.liberarCena(), 50);
      }
    }, atraso);
    this.limpezas.push(() => {
      janela.clearTimeout(t);
      if (ocioso !== undefined) {
        if (typeof janela.cancelIdleCallback === 'function') janela.cancelIdleCallback(ocioso);
        janela.clearTimeout(ocioso);
      }
      this.liberarCena();
    });
  }

  private atualizarTextosFinais(): void {
    for (const el of this.marca().nativeElement.querySelectorAll<HTMLElement>('.esq, .dir, .store')) {
      el.style.opacity = '1';
      el.style.transform = 'none';
    }
  }

  // ---------------------------------------------------------------- pausa
  private observarPalco(): void {
    const palco = this.palco().nativeElement;
    let naTela = true;
    const atualizar = () => {
      const agora = naTela && this.doc.visibilityState === 'visible';
      palco.classList.toggle('pausada', !agora);
      if (agora && !this.visivel && this.pendente !== null) {
        this.visivel = true;
        this.cena?.definirProgresso(this.pendente);
        this.pendente = null;
      }
      this.visivel = agora;
    };
    const io = new IntersectionObserver(([e]) => {
      naTela = e.isIntersecting;
      atualizar();
    });
    io.observe(palco);
    this.doc.addEventListener('visibilitychange', atualizar);

    const ro = new ResizeObserver(() => {
      this.cena?.redimensionar(palco.clientWidth, palco.clientHeight);
      this.cena?.encaixarLogo(this.medirSlot());
    });
    ro.observe(palco);
    // O slot muda de tamanho quando a altura real das maiúsculas é medida (fonte carregada).
    const slot = this.marca().nativeElement.querySelector('.slot-i');
    const roSlot = new ResizeObserver(() => this.cena?.encaixarLogo(this.medirSlot()));
    if (slot) roSlot.observe(slot);
    void this.doc.fonts?.ready.then(() => this.cena?.encaixarLogo(this.medirSlot()));

    this.limpezas.push(() => {
      io.disconnect();
      ro.disconnect();
      roSlot.disconnect();
      this.doc.removeEventListener('visibilitychange', atualizar);
    });
  }

  /** Slot do "I" em px relativos ao canvas: onde o peão 3D termina. */
  private medirSlot(): RetanguloSlot | null {
    const slot = this.marca().nativeElement.querySelector('.slot-i');
    if (!slot) return null;
    const r = slot.getBoundingClientRect();
    const c = this.canvas().nativeElement.getBoundingClientRect();
    if (r.height <= 0) return null;
    return { x: r.left - c.left, y: r.top - c.top, largura: r.width, altura: r.height };
  }

  // ---------------------------------------------------------------- fallback e limpeza
  private readonly aoPerderContexto = (e: Event) => {
    e.preventDefault();
    if (!this.concluida) this.cair(new Error('contexto WebGL perdido'));
  };

  private cair(erro: unknown): void {
    if (this.encerrada || this.concluida) return;
    console.warn('[intro] usando a logo estática:', erro);
    this.encerrar();
    this.falhou.emit();
  }

  private liberarCena(): void {
    const cena = this.cena;
    this.cena = null;
    this.canvas().nativeElement.removeEventListener('webglcontextlost', this.aoPerderContexto);
    cena?.descartar();
  }

  private encerrar(): void {
    if (this.encerrada) return;
    this.encerrada = true;
    for (const limpar of this.limpezas.splice(0)) limpar();
    this.liberarCena();
    this.travarScroll(false);
  }

  /** Enquanto carrega, o scroll não anda: ele só controla a cena depois de tudo pronto. */
  private travarScroll(travar: boolean): void {
    const raiz = this.doc.documentElement;
    if (travar) {
      this.overflowAnterior = raiz.style.overflow;
      raiz.style.overflow = 'hidden';
    } else if (raiz.style.overflow === 'hidden') {
      raiz.style.overflow = this.overflowAnterior;
    }
  }
}
