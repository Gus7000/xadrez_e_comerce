import { DOCUMENT, DestroyRef, Injectable, inject, signal } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';
import { movimentoReduzido } from './acessibilidade.service';

export type EstadoLeitura = 'parado' | 'lendo' | 'pausado';

/** Um trecho a falar e o bloco da página que ele destaca (se houver). */
interface Trecho {
  texto: string;
  bloco: Element | null;
}

/** Classe do bloco sendo lido (estilo em styles.css). */
export const CLASSE_LEITURA = 'gb-leitura-atual';
export const VELOCIDADE_MIN = 0.8;
export const VELOCIDADE_MAX = 1.5;
/**
 * Tamanho máximo de cada fala. As vozes online do Chrome param no meio de falas com mais de
 * ~14 s; 160 caracteres dão uns 10 s em 1x.
 */
export const MAX_CARACTERES = 160;

/** O que nunca é lido em "Ler esta página": navegação, rodapé, botões, ícones e o que está escondido. */
const IGNORAR = [
  'nav', 'footer', 'button', '[role="button"]', '[aria-hidden="true"]', '[hidden]', 'script', 'style', 'template',
  'noscript', 'select', 'textarea', 'mat-icon', '.mat-icon', 'app-logo', '.gb-sr-only', '.cdk-visually-hidden',
].join(',');
/** Blocos: cada um vira um destaque; o texto dentro deles é lido junto. */
const BLOCOS = 'p,h1,h2,h3,h4,h5,h6,li,dt,dd,th,td,caption,figcaption,blockquote,legend,label,div,section,article,figure,form,fieldset,main';

/**
 * Divide um texto em frases curtas (uma fala por vez): quebra no fim da frase, depois em
 * vírgula/ponto e vírgula e, se ainda for longa, entre palavras.
 */
export function dividirEmFrases(texto: string, max = MAX_CARACTERES): string[] {
  const limpo = texto.replace(/\s+/g, ' ').trim();
  if (!limpo) return [];
  // Fim de frase = pontuação seguida de espaço ("1.299" e "4,5" não quebram).
  const frases = limpo.split(/(?<=[.!?…]["'”»)]*)\s+/);
  const saida: string[] = [];
  for (const frase of frases.map((f) => f.trim()).filter(Boolean)) {
    if (frase.length <= max) { saida.push(frase); continue; }
    let atual = '';
    for (const parte of frase.split(/(?<=[,;:])\s+/)) {
      if (parte.length > max) {
        if (atual) { saida.push(atual); atual = ''; }
        saida.push(...porPalavras(parte, max));
      } else if ((atual ? atual.length + 1 : 0) + parte.length > max) {
        saida.push(atual);
        atual = parte;
      } else {
        atual = atual ? `${atual} ${parte}` : parte;
      }
    }
    if (atual) saida.push(atual);
  }
  return saida;
}

function porPalavras(texto: string, max: number): string[] {
  const saida: string[] = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    if (atual && atual.length + 1 + palavra.length > max) { saida.push(atual); atual = palavra; }
    else atual = atual ? `${atual} ${palavra}` : palavra;
  }
  if (atual) saida.push(atual);
  return saida;
}

/** Voz preferida: pt-BR; senão qualquer pt; senão null (a padrão do navegador). */
export function escolherVoz(vozes: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const idioma = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase();
  const ptBr = vozes.filter((v) => idioma(v) === 'pt-br');
  if (ptBr.length) return ptBr.find((v) => v.default) ?? ptBr.find((v) => v.localService) ?? ptBr[0];
  return vozes.find((v) => idioma(v).startsWith('pt')) ?? null;
}

/**
 * Lê em voz alta o conteúdo da página com a Web Speech API (speechSynthesis), uma frase por vez,
 * destacando o bloco lido. Não substitui leitor de tela: não usa aria-live e não mexe no foco.
 * Pausar é cancelar e lembrar a posição (pause/resume do Chrome falha com vozes online e não
 * existe no Android); "Continuar" recomeça a frase interrompida.
 */
@Injectable({ providedIn: 'root' })
export class LeitorVozService {
  private readonly documento = inject(DOCUMENT);
  private readonly janela = this.documento.defaultView;
  private readonly synth: SpeechSynthesis | null =
    this.janela?.speechSynthesis && typeof this.janela.SpeechSynthesisUtterance === 'function'
      ? this.janela.speechSynthesis
      : null;

  /** API presente e com pelo menos uma voz (Firefox no Android expõe a API sem vozes). */
  readonly suportado = signal(this.synth !== null);
  readonly estado = signal<EstadoLeitura>('parado');
  readonly velocidade = signal(1);
  readonly voz = signal<SpeechSynthesisVoice | null>(null);
  /** Quem pediu a leitura em andamento ('pagina', 'selecao' ou o que lerTexto recebeu); null parado. */
  readonly origem = signal<string | null>(null);

  private fila: Trecho[] = [];
  private indice = 0;
  /** Muda a cada parada: callbacks de falas canceladas não avançam a fila. */
  private geracao = 0;
  private destacado: Element | null = null;
  private ultimaSelecao = '';

  constructor() {
    const synth = this.synth;
    if (synth) {
      const atualizar = () => {
        const vozes = synth.getVoices();
        this.voz.set(escolherVoz(vozes));
        if (vozes.length) this.suportado.set(true);
      };
      atualizar();
      synth.addEventListener?.('voiceschanged', atualizar);
      // Sem vozes depois de um tempo: o navegador não fala (ex.: Firefox no Android). Esconde.
      if (!synth.getVoices().length) {
        const espera = setTimeout(() => { if (!synth.getVoices().length) this.suportado.set(false); }, 2000);
        inject(DestroyRef).onDestroy(() => clearTimeout(espera));
      }
      // Seleção feita na página (o clique no painel pode desfazê-la antes de "Ler a seleção").
      const lembrarSelecao = () => {
        const sel = this.janela?.getSelection?.();
        const texto = sel?.toString().trim() ?? '';
        const no = sel?.anchorNode;
        const el = no instanceof Element ? no : no?.parentElement;
        if (texto && !el?.closest('.gb-a11y-painel')) this.ultimaSelecao = texto;
      };
      this.documento.addEventListener('selectionchange', lembrarSelecao);
      inject(DestroyRef).onDestroy(() => {
        this.documento.removeEventListener('selectionchange', lembrarSelecao);
        synth.removeEventListener?.('voiceschanged', atualizar);
        this.parar();
      });
    }
    // Trocar de página para a leitura.
    const sub = inject(Router).events.pipe(filter((e) => e instanceof NavigationStart)).subscribe(() => this.parar());
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  /** Lê um texto pronto (ex.: "Ouvir descrição" do produto), destacando o elemento indicado. */
  lerTexto(texto: string, bloco: Element | null = null, origem = 'texto'): void {
    this.iniciar(dividirEmFrases(texto).map((t) => ({ texto: t, bloco })), origem);
  }

  /** Lê o <main> da página, pulando navegação, rodapé, botões e o que está escondido. */
  lerPagina(): void {
    const main = this.documento.querySelector('main');
    if (!main) return;
    const trechos: Trecho[] = [];
    for (const { bloco, texto } of blocosDeTexto(main)) {
      for (const frase of dividirEmFrases(texto)) trechos.push({ texto: frase, bloco });
    }
    this.iniciar(trechos, 'pagina');
  }

  /** Lê o texto selecionado. Devolve false quando não há seleção. */
  lerSelecao(): boolean {
    const atual = this.janela?.getSelection?.()?.toString().trim() ?? '';
    const texto = atual || this.ultimaSelecao;
    if (!texto) return false;
    this.lerTexto(texto, null, 'selecao');
    return true;
  }

  pausar(): void {
    if (this.estado() !== 'lendo' || !this.synth) return;
    this.geracao++;
    this.synth.cancel();
    this.estado.set('pausado');
  }

  continuar(): void {
    if (this.estado() !== 'pausado') return;
    this.estado.set('lendo');
    this.falar(++this.geracao);
  }

  parar(): void {
    this.geracao++;
    if (this.estado() !== 'parado') this.synth?.cancel();
    this.fila = [];
    this.indice = 0;
    this.destacar(null);
    this.origem.set(null);
    this.estado.set('parado');
  }

  definirVelocidade(valor: number): void {
    const v = Math.round(Math.min(VELOCIDADE_MAX, Math.max(VELOCIDADE_MIN, valor)) * 10) / 10;
    this.velocidade.set(v);
    // Lendo: a nova velocidade vale a partir da frase atual.
    if (this.estado() === 'lendo' && this.synth) {
      this.geracao++;
      this.synth.cancel();
      this.falar(++this.geracao);
    }
  }

  private iniciar(trechos: Trecho[], origem: string): void {
    if (!this.synth) return;
    this.parar();
    if (!trechos.length) return;
    this.origem.set(origem);
    this.fila = trechos;
    this.indice = 0;
    this.estado.set('lendo');
    this.falar(++this.geracao);
  }

  private falar(geracao: number): void {
    const synth = this.synth;
    const trecho = this.fila[this.indice];
    if (!synth || !trecho) { this.parar(); return; }
    this.destacar(trecho.bloco);
    const fala = new (this.janela as Window & typeof globalThis).SpeechSynthesisUtterance(trecho.texto);
    const voz = this.voz();
    if (voz) fala.voice = voz;
    fala.lang = voz?.lang ?? 'pt-BR';
    fala.rate = this.velocidade();
    const seguir = () => {
      if (geracao !== this.geracao) return; // fala cancelada (pausa, parada, nova leitura)
      this.indice++;
      if (this.indice < this.fila.length) this.falar(geracao);
      else this.parar();
    };
    fala.onend = seguir;
    fala.onerror = (e) => {
      if (geracao !== this.geracao) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      seguir(); // erro numa frase não trava o resto
    };
    synth.speak(fala);
  }

  private destacar(bloco: Element | null): void {
    if (bloco === this.destacado) return;
    this.destacado?.classList.remove(CLASSE_LEITURA);
    this.destacado = bloco;
    if (!bloco) return;
    bloco.classList.add(CLASSE_LEITURA);
    bloco.scrollIntoView?.({ block: 'center', behavior: movimentoReduzido(this.documento) ? 'auto' : 'smooth' });
  }
}

/**
 * Percorre os nós de texto do contêiner e agrupa os consecutivos pelo bloco mais próximo
 * (parágrafo, título, item, célula, div...). Pula o que está em IGNORAR e o que não aparece.
 */
export function blocosDeTexto(raiz: Element): { bloco: Element; texto: string }[] {
  const doc = raiz.ownerDocument;
  const andador = doc.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const saida: { bloco: Element; texto: string; caixa: Element | null }[] = [];
  const visivel = new Map<Element, boolean>();
  const janela = doc.defaultView;
  /** Elemento "caixa" (não inline) mais próximo dentro do bloco: caixas vizinhas ganham espaço entre si. */
  const caixaDe = (el: Element, bloco: Element): Element => {
    for (let e: Element | null = el; e && e !== bloco; e = e.parentElement) {
      const d = janela?.getComputedStyle(e).display ?? 'inline';
      if (d !== 'inline' && d !== 'contents') return e;
    }
    return bloco;
  };
  const juntar = (bloco: Element, caixa: Element, texto: string) => {
    const ultimo = saida.at(-1);
    if (ultimo?.bloco === bloco) {
      ultimo.texto += ultimo.caixa !== caixa ? ` ${texto}` : texto;
      ultimo.caixa = caixa;
    } else {
      saida.push({ bloco, texto, caixa });
    }
  };
  for (let no = andador.nextNode(); no; no = andador.nextNode()) {
    if (no instanceof Element) {
      // Imagem com nome (ex.: estrelas "4,5 de 5 estrelas"): lê o rótulo e pula o que tem dentro.
      if (no.getAttribute('role') === 'img' && no.getAttribute('aria-label') && !no.closest(IGNORAR) && estaVisivel(no, visivel)) {
        const bloco = no.closest(BLOCOS) ?? raiz;
        juntar(bloco, no, no.getAttribute('aria-label')!);
        let ultimo: Node = no;
        while (ultimo.lastChild) ultimo = ultimo.lastChild;
        andador.currentNode = ultimo; // o próximo nextNode() já sai do elemento
      }
      continue;
    }
    const pai = no.parentElement;
    const texto = no.textContent?.replace(/\s+/g, ' ') ?? '';
    if (!pai || !texto.trim() || pai.closest(IGNORAR)) continue;
    if (!estaVisivel(pai, visivel)) continue;
    const bloco = pai.closest(BLOCOS) ?? raiz;
    juntar(bloco, caixaDe(pai, bloco), texto);
  }
  return saida
    .map(({ bloco, texto }) => ({ bloco, texto: texto.replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim() }))
    .filter((b) => b.texto);
}

function estaVisivel(el: Element, cache: Map<Element, boolean>): boolean {
  const salvo = cache.get(el);
  if (salvo !== undefined) return salvo;
  // checkVisibility (navegadores atuais) cobre display:none e content-visibility; sem ela, considera visível.
  const comVisibilidade = el as Element & { checkVisibility?: (o?: object) => boolean };
  const v = typeof comVisibilidade.checkVisibility === 'function'
    ? comVisibilidade.checkVisibility({ visibilityProperty: true })
    : true;
  cache.set(el, v);
  return v;
}
