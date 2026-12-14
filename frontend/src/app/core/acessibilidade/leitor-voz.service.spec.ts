import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { CLASSE_LEITURA, LeitorVozService, MAX_CARACTERES, blocosDeTexto, dividirEmFrases, escolherVoz } from './leitor-voz.service';

@Component({ template: '' })
class Vazio {}

/** Fala simulada: guarda o texto e os callbacks; o teste decide quando ela termina. */
class FalaFalsa {
  voice: SpeechSynthesisVoice | null = null;
  lang = '';
  rate = 1;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

function voz(lang: string, nome = lang, extra: Partial<SpeechSynthesisVoice> = {}): SpeechSynthesisVoice {
  return { lang, name: nome, default: false, localService: true, voiceURI: nome, ...extra } as SpeechSynthesisVoice;
}

class SynthFalso {
  vozes: SpeechSynthesisVoice[] = [];
  faladas: FalaFalsa[] = [];
  cancelados = 0;
  private ouvintes: (() => void)[] = [];
  getVoices() { return this.vozes; }
  speak(f: FalaFalsa) { this.faladas.push(f); }
  cancel() { this.cancelados++; }
  addEventListener(_: string, fn: () => void) { this.ouvintes.push(fn); }
  removeEventListener() { /* nada */ }
  /** As vozes chegam depois (Chrome). */
  chegaramVozes(v: SpeechSynthesisVoice[]) { this.vozes = v; this.ouvintes.forEach((fn) => fn()); }
  /** Termina a fala atual (dispara onend). */
  terminar() { this.faladas.at(-1)!.onend?.(); }
}

describe('dividirEmFrases', () => {
  it('quebra no fim das frases', () => {
    expect(dividirEmFrases('Bom dia. Tudo bem? Sim!  ')).toEqual(['Bom dia.', 'Tudo bem?', 'Sim!']);
  });

  it('frase longa vira pedaços de até MAX_CARACTERES, nas vírgulas e depois entre palavras', () => {
    const longa = `${'palavra '.repeat(30).trim()}, ${'outra '.repeat(40).trim()}.`;
    const partes = dividirEmFrases(longa);
    expect(partes.length).toBeGreaterThan(1);
    expect(partes.every((p) => p.length <= MAX_CARACTERES)).toBe(true);
    expect(partes.join(' ').replace(/\s+/g, ' ')).toBe(longa);
  });

  it('ponto de milhar e vírgula decimal não quebram a frase', () => {
    expect(dividirEmFrases('Preço: R$ 1.299,90. Nota 4,5.')).toEqual(['Preço: R$ 1.299,90.', 'Nota 4,5.']);
  });

  it('texto vazio não gera falas', () => {
    expect(dividirEmFrases('   ')).toEqual([]);
  });
});

describe('escolherVoz', () => {
  it('prefere pt-BR (aceita pt_BR), depois pt, senão a padrão (null)', () => {
    expect(escolherVoz([voz('en-US'), voz('pt-PT'), voz('pt_BR', 'Brasil')])?.name).toBe('Brasil');
    expect(escolherVoz([voz('en-US'), voz('pt-PT', 'Portugal')])?.name).toBe('Portugal');
    expect(escolherVoz([voz('en-US')])).toBeNull();
  });

  it('entre várias pt-BR, fica com a marcada como padrão', () => {
    expect(escolherVoz([voz('pt-BR', 'A'), voz('pt-BR', 'B', { default: true })])?.name).toBe('B');
  });
});

describe('blocosDeTexto', () => {
  it('lê o conteúdo e pula navegação, rodapé, botões, ícones e o que está escondido', () => {
    const main = document.createElement('main');
    main.innerHTML = `
      <nav><a href="/">Menu</a></nav>
      <h1>Título</h1>
      <p>Primeiro <strong>parágrafo</strong>.<button>Comprar</button></p>
      <div aria-hidden="true">Decorativo</div>
      <p><mat-icon>shopping_bag</mat-icon> Com ícone</p>
      <span class="gb-sr-only">Só leitor de tela</span>
      <footer>Rodapé</footer>`;
    expect(blocosDeTexto(main).map((b) => b.texto)).toEqual(['Título', 'Primeiro parágrafo.', 'Com ícone']);
  });

  it('separa caixas vizinhas (preço e etiqueta) e lê o rótulo das estrelas (role="img")', () => {
    const main = document.createElement('main');
    main.innerHTML = `
      <div class="preco"><span style="display:inline-block">R$ 1.299,90</span><span style="display:inline-block">Últimas 2 unidades</span></div>
      <p><span role="img" aria-label="4,5 de 5 estrelas"><mat-icon>star</mat-icon><b>x</b></span> <span>12 avaliações</span></p>`;
    document.body.append(main);
    expect(blocosDeTexto(main).map((b) => b.texto)).toEqual(['R$ 1.299,90 Últimas 2 unidades', '4,5 de 5 estrelas 12 avaliações']);
    main.remove();
  });
});

describe('LeitorVozService', () => {
  let synth: SynthFalso;

  function criar(): LeitorVozService {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'a', component: Vazio }, { path: 'b', component: Vazio }])] });
    return TestBed.inject(LeitorVozService);
  }

  beforeEach(() => {
    synth = new SynthFalso();
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', FalaFalsa);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.querySelector('main')?.remove();
  });

  it('escolhe a voz pt-BR quando a lista chega (voiceschanged)', () => {
    const leitor = criar();
    expect(leitor.voz()).toBeNull();
    synth.chegaramVozes([voz('en-US'), voz('pt-BR', 'Luciana')]);
    expect(leitor.voz()?.name).toBe('Luciana');
    leitor.lerTexto('Olá.');
    expect(synth.faladas[0].voice?.name).toBe('Luciana');
    expect(synth.faladas[0].lang).toBe('pt-BR');
  });

  it('fala uma frase por vez, na velocidade escolhida, e termina parado', () => {
    synth.vozes = [voz('pt-BR')];
    const leitor = criar();
    leitor.definirVelocidade(1.5);
    leitor.lerTexto('Primeira. Segunda.');
    expect(synth.faladas.map((f) => f.text)).toEqual(['Primeira.']);
    expect(synth.faladas[0].rate).toBe(1.5);
    expect(leitor.estado()).toBe('lendo');
    synth.terminar();
    expect(synth.faladas.map((f) => f.text)).toEqual(['Primeira.', 'Segunda.']);
    synth.terminar();
    expect(leitor.estado()).toBe('parado');
  });

  it('velocidade fica entre 0,8x e 1,5x', () => {
    synth.vozes = [voz('pt-BR')];
    const leitor = criar();
    leitor.definirVelocidade(3);
    expect(leitor.velocidade()).toBe(1.5);
    leitor.definirVelocidade(0.2);
    expect(leitor.velocidade()).toBe(0.8);
  });

  it('pausar cancela e "Continuar" recomeça a frase interrompida; a fala cancelada não avança', () => {
    synth.vozes = [voz('pt-BR')];
    const leitor = criar();
    leitor.lerTexto('Uma. Duas.');
    const interrompida = synth.faladas[0];
    leitor.pausar();
    expect(leitor.estado()).toBe('pausado');
    interrompida.onend?.(); // o navegador avisa o fim da fala cancelada
    expect(synth.faladas.length).toBe(1);
    leitor.continuar();
    expect(synth.faladas.map((f) => f.text)).toEqual(['Uma.', 'Uma.']);
  });

  it('"Ler esta página" lê o <main> e destaca o bloco lido', () => {
    synth.vozes = [voz('pt-BR')];
    const main = document.createElement('main');
    main.innerHTML = '<h1>Catálogo</h1><p>Texto do parágrafo.</p>';
    document.body.append(main);
    const leitor = criar();
    leitor.lerPagina();
    expect(synth.faladas[0].text).toBe('Catálogo');
    expect(main.querySelector('h1')!.classList).toContain(CLASSE_LEITURA);
    synth.terminar();
    expect(main.querySelector('h1')!.classList).not.toContain(CLASSE_LEITURA);
    expect(main.querySelector('p')!.classList).toContain(CLASSE_LEITURA);
    leitor.parar();
    expect(main.querySelector(`.${CLASSE_LEITURA}`)).toBeNull();
  });

  it('"Ler a seleção" sem nada selecionado avisa (false) e não fala', () => {
    synth.vozes = [voz('pt-BR')];
    const leitor = criar();
    expect(leitor.lerSelecao()).toBe(false);
    expect(synth.faladas.length).toBe(0);
  });

  it('para ao trocar de rota', async () => {
    synth.vozes = [voz('pt-BR')];
    const leitor = criar();
    await TestBed.inject(Router).navigateByUrl('/a');
    leitor.lerTexto('Uma. Duas.');
    const cancelados = synth.cancelados;
    await TestBed.inject(Router).navigateByUrl('/b');
    expect(leitor.estado()).toBe('parado');
    expect(synth.cancelados).toBeGreaterThan(cancelados);
  });

  it('sem a API (navegador sem suporte): não é suportado e não fala', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    Reflect.deleteProperty(window, 'speechSynthesis');
    const leitor = criar();
    expect(leitor.suportado()).toBe(false);
    expect(() => leitor.lerTexto('Olá.')).not.toThrow();
    expect(leitor.estado()).toBe('parado');
  });

  it('API presente mas sem nenhuma voz (Firefox no Android): esconde depois da espera', () => {
    vi.useFakeTimers();
    const leitor = criar();
    expect(leitor.suportado()).toBe(true);
    vi.advanceTimersByTime(2100);
    expect(leitor.suportado()).toBe(false);
  });
});
