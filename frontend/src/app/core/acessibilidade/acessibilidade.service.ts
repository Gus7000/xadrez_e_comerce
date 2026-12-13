import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

/** Chave do localStorage. O script inline do index.html lê a mesma chave antes do Angular. */
export const CHAVE_A11Y = 'gambito.a11y';

export type TamanhoTexto = 100 | 125 | 150 | 200;
export type Contraste = 'padrao' | 'alto-claro' | 'alto-escuro';

export interface PreferenciasA11y {
  texto: TamanhoTexto;
  espacamento: boolean;
  contraste: Contraste;
  fonteLegivel: boolean;
  destacarLinks: boolean;
  cinza: boolean;
  pausarAnimacoes: boolean;
}

export const PADRAO_A11Y: PreferenciasA11y = {
  texto: 100,
  espacamento: false,
  contraste: 'padrao',
  fonteLegivel: false,
  destacarLinks: false,
  cinza: false,
  pausarAnimacoes: false,
};

/** Atributos data-* que o serviço controla no <html> (sem atributo = visual padrão). */
export const ATRIBUTOS_A11Y = ['texto', 'espacamento', 'contraste', 'fonte', 'links', 'cinza', 'movimento'] as const;
type Atributo = (typeof ATRIBUTOS_A11Y)[number];

const TAMANHOS: readonly TamanhoTexto[] = [100, 125, 150, 200];

/**
 * Preferências de acessibilidade da loja e do admin. Guarda o estado em signals, grava no
 * localStorage (o que é gravado é o próprio mapa de atributos, para o script do index.html
 * aplicar antes do Angular) e marca o <html> com data-*; o CSS de cada opção fica em styles.css.
 *
 * Sem escolha salva, segue o sistema: prefers-contrast: more liga o alto contraste e
 * prefers-reduced-motion: reduce liga "Pausar animações". Com forced-colors: active (alto
 * contraste do Windows), as paletas da loja não são aplicadas: quem manda nas cores é o sistema.
 */
@Injectable({ providedIn: 'root' })
export class AcessibilidadeService {
  private readonly documento = inject(DOCUMENT);
  private readonly janela = this.documento.defaultView;

  /** true quando a pessoa já mexeu no painel (há algo salvo). */
  private readonly escolhido = signal(false);
  private readonly estado = signal<PreferenciasA11y>({ ...PADRAO_A11Y });

  readonly preferencias = this.estado.asReadonly();
  readonly texto = computed(() => this.estado().texto);
  readonly espacamento = computed(() => this.estado().espacamento);
  readonly contraste = computed(() => this.estado().contraste);
  readonly fonteLegivel = computed(() => this.estado().fonteLegivel);
  readonly destacarLinks = computed(() => this.estado().destacarLinks);
  readonly cinza = computed(() => this.estado().cinza);
  readonly pausarAnimacoes = computed(() => this.estado().pausarAnimacoes);
  /** Alto contraste do Windows ativo: o painel avisa e não troca as cores. */
  readonly coresDoSistema = signal(this.consulta('(forced-colors: active)'));
  /** Alguma opção difere do padrão (habilita "Restaurar padrão"). */
  readonly alterado = computed(() => {
    const e = this.estado();
    return (Object.keys(PADRAO_A11Y) as (keyof PreferenciasA11y)[]).some((k) => e[k] !== PADRAO_A11Y[k]);
  });

  constructor() {
    const salvo = this.ler();
    if (salvo) {
      this.escolhido.set(true);
      this.estado.set(salvo);
    } else {
      this.estado.set(this.doSistema());
    }
    this.aplicar();
    this.observarSistema();
  }

  definir<K extends keyof PreferenciasA11y>(chave: K, valor: PreferenciasA11y[K]): void {
    this.escolhido.set(true);
    this.estado.update((e) => ({ ...e, [chave]: valor }));
    this.aplicar();
    this.gravar();
  }

  /** Volta ao visual padrão e esquece a escolha (o sistema volta a valer). */
  restaurar(): void {
    this.escolhido.set(false);
    try {
      this.janela?.localStorage.removeItem(CHAVE_A11Y);
    } catch {
      /* storage bloqueado: nada a apagar */
    }
    this.estado.set(this.doSistema());
    this.aplicar();
  }

  /** O que o sistema operacional já pede, para quem ainda não escolheu nada. */
  private doSistema(): PreferenciasA11y {
    const contraste: Contraste = this.consulta('(prefers-contrast: more)')
      ? this.consulta('(prefers-color-scheme: dark)') ? 'alto-escuro' : 'alto-claro'
      : 'padrao';
    return { ...PADRAO_A11Y, contraste, pausarAnimacoes: this.consulta('(prefers-reduced-motion: reduce)') };
  }

  private observarSistema(): void {
    const reavaliar = () => {
      this.coresDoSistema.set(this.consulta('(forced-colors: active)'));
      if (!this.escolhido()) this.estado.set(this.doSistema());
      this.aplicar();
    };
    for (const q of ['(prefers-contrast: more)', '(prefers-reduced-motion: reduce)', '(forced-colors: active)', '(prefers-color-scheme: dark)']) {
      this.janela?.matchMedia?.(q)?.addEventListener?.('change', reavaliar);
    }
  }

  /** Mapa atributo → valor; ausente = padrão. É também o que vai para o localStorage. */
  private atributos(e: PreferenciasA11y): Partial<Record<Atributo, string>> {
    const a: Partial<Record<Atributo, string>> = {};
    if (e.texto !== 100) a.texto = String(e.texto);
    if (e.espacamento) a.espacamento = 'amplo';
    if (e.contraste !== 'padrao') a.contraste = e.contraste;
    if (e.fonteLegivel) a.fonte = 'legivel';
    if (e.destacarLinks) a.links = 'destacados';
    if (e.cinza) a.cinza = 'ativo';
    if (e.pausarAnimacoes) a.movimento = 'reduzido';
    return a;
  }

  private aplicar(): void {
    const html = this.documento.documentElement;
    const a = this.atributos(this.estado());
    if (this.coresDoSistema()) delete a.contraste;
    for (const nome of ATRIBUTOS_A11Y) {
      const valor = a[nome];
      if (valor) html.setAttribute(`data-${nome}`, valor);
      else html.removeAttribute(`data-${nome}`);
    }
  }

  private gravar(): void {
    try {
      this.janela?.localStorage.setItem(CHAVE_A11Y, JSON.stringify(this.atributos(this.estado())));
    } catch {
      /* storage bloqueado: vale só nesta página */
    }
  }

  private ler(): PreferenciasA11y | null {
    let bruto: string | null = null;
    try {
      bruto = this.janela?.localStorage.getItem(CHAVE_A11Y) ?? null;
    } catch {
      return null;
    }
    if (!bruto) return null;
    try {
      const a = JSON.parse(bruto) as Partial<Record<Atributo, unknown>>;
      if (!a || typeof a !== 'object') return null;
      const texto = Number(a.texto ?? 100) as TamanhoTexto;
      return {
        texto: TAMANHOS.includes(texto) ? texto : 100,
        espacamento: a.espacamento === 'amplo',
        contraste: a.contraste === 'alto-claro' || a.contraste === 'alto-escuro' ? a.contraste : 'padrao',
        fonteLegivel: a.fonte === 'legivel',
        destacarLinks: a.links === 'destacados',
        cinza: a.cinza === 'ativo',
        pausarAnimacoes: a.movimento === 'reduzido',
      };
    } catch {
      return null; // JSON corrompido: segue o padrão
    }
  }

  private consulta(q: string): boolean {
    return this.janela?.matchMedia?.(q)?.matches ?? false;
  }
}

/**
 * Movimento reduzido: opção "Pausar animações" (data-movimento no <html>) ou preferência do
 * sistema. Para quem decide em JS se anima (rolagem suave, revelar ao rolar, transição de página).
 */
export function movimentoReduzido(doc: Document | null | undefined = globalThis.document, semSuporte = false): boolean {
  if (doc?.documentElement?.hasAttribute('data-movimento')) return true;
  return doc?.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? semSuporte;
}
