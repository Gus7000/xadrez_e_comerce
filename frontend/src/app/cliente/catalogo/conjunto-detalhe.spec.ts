import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TIMEOUT_AXE, violacoesAxe, violacoesAxeEmCadaContraste } from '../../../testing/axe';
import { ConjuntoDetalhe } from './conjunto-detalhe';
import { By } from '@angular/platform-browser';
import { Esqueleto } from '../../shared/ui';

// O axe é lento na primeira execução de cada worker (vale só para este arquivo).
vi.setConfig({ testTimeout: TIMEOUT_AXE });

const API = 'http://localhost:8080';

function jogo(id: number, avaliacoes: { media: number | null; total: number }) {
  return {
    id, nome: 'Clássico Gambito', preco: 499, descricao: 'Conjunto.', estoqueDisponivel: 3,
    kitPeca: { id, itens: [], fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
    tabuleiro: { id, tamanho: '45 cm', material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
    relogio: null, imagemPrincipalUrl: null, galeria: [],
    mediaAvaliacoes: avaliacoes.media, totalAvaliacoes: avaliacoes.total,
  };
}

// O jsdom não tem IntersectionObserver (gatilho "on viewport" do @defer): nunca dispara aqui.
class ObservadorInerte { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }

describe('Detalhe do conjunto: avaliações', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    vi.stubGlobal('IntersectionObserver', ObservadorInerte);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(),
        provideRouter([{ path: 'catalogo/:id', component: ConjuntoDetalhe }], withComponentInputBinding())],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    http.verify();
  });

  async function abrir(url: string, avaliacoes = { media: 4.5 as number | null, total: 12 }) {
    await harness.navigateByUrl(url, ConjuntoDetalhe);
    http.expectOne(`${API}/cliente/jogo-xadrez/1`).flush(jogo(1, avaliacoes));
    http.expectOne(`${API}/cliente/jogo-xadrez`).flush([]);
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement!;
  }

  it('topo mostra estrelas e "12 avaliações"; a seção só carrega ao chegar nela', async () => {
    const root = await abrir('/catalogo/1');
    const nota = root.querySelector<HTMLAnchorElement>('.nota-topo')!;
    expect(nota.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('4,5 de 5 estrelas');
    expect(nota.textContent).toContain('12 avaliações');
    expect(root.querySelector('app-avaliacoes-produto')).toBeNull();
    http.expectNone((r) => r.url.includes('/avaliacoes'));
    expect(await violacoesAxeEmCadaContraste(root)).toEqual([]);
  });

  it('antes do @defer: título "Avaliações" visível e o esqueleto do resumo no placeholder', async () => {
    const root = await abrir('/catalogo/1');
    const secao = root.querySelector<HTMLElement>('section#avaliacoes')!;
    expect(secao.getAttribute('aria-labelledby')).toBe('titulo-avaliacoes');
    expect(root.querySelector('#titulo-avaliacoes')!.textContent).toContain('Avaliações');
    const espera = secao.querySelector('.avaliacoes-espera[role="status"]')!;
    expect(espera.getAttribute('aria-label')).toBe('Carregando as avaliações');
    // Um esqueleto do resumo, na largura da coluna dele (a largura toda no celular).
    // O jsdom descarta min() no style, então confere o input do gb-esqueleto.
    const esqueletos = harness.fixture.debugElement.queryAll(By.directive(Esqueleto));
    expect(espera.querySelectorAll('gb-esqueleto').length).toBe(1);
    expect(esqueletos.at(-1)!.componentInstance.largura()).toBe('min(100%, 20rem)');
  });

  it('sem avaliações: o topo não mostra estrelas, mas a seção "Avaliações" continua lá', async () => {
    const root = await abrir('/catalogo/1', { media: null, total: 0 });
    expect(root.querySelector('.nota-topo')).toBeNull();
    expect(root.querySelector('section#avaliacoes #titulo-avaliacoes')).not.toBeNull();
    expect(root.querySelector('#avaliacoes .avaliacoes-espera')).not.toBeNull();
    expect(await violacoesAxe(root)).toEqual([]);
  });

  it('com #avaliar (vindo do pedido) a seção carrega na hora', async () => {
    const root = await abrir('/catalogo/1#avaliar');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(root.querySelector('app-avaliacoes-produto')).not.toBeNull();
    http.expectOne(`${API}/cliente/jogo-xadrez/1/avaliacoes/resumo`).flush({ media: 4.5, total: 12, distribuicao: { 1: 0, 2: 0, 3: 1, 4: 4, 5: 7 } });
    http.expectOne((r) => r.url === `${API}/cliente/jogo-xadrez/1/avaliacoes`).flush({ items: [], page: 0, pageSize: 5, totalItems: 12, totalPages: 3 });
  });

  it('"Ouvir descrição": escondido sem suporte a voz', async () => {
    const root = await abrir('/catalogo/1');
    expect([...root.querySelectorAll('button')].some((b) => b.textContent?.includes('Ouvir descrição'))).toBe(false);
  });

  it('"Ouvir descrição": com voz, fala a frase do conjunto e o mesmo botão para', async () => {
    const falas: string[] = [];
    vi.stubGlobal('speechSynthesis', {
      getVoices: () => [{ lang: 'pt-BR', name: 'Luciana', default: true, localService: true }],
      speak: (f: { text: string }) => falas.push(f.text), cancel: () => undefined,
      addEventListener: () => undefined, removeEventListener: () => undefined,
    });
    vi.stubGlobal('SpeechSynthesisUtterance', class { onend = null; onerror = null; constructor(public text: string) {} });
    const root = await abrir('/catalogo/1');
    const ouvir = () => [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => /Ouvir descrição|Parar a descrição/.test(b.textContent ?? ''))!;
    ouvir().click();
    harness.detectChanges();
    expect(falas[0]).toBe('Clássico Gambito.');
    expect(ouvir().textContent).toContain('Parar a descrição');
    expect(root.querySelector('article.info')!.classList).toContain('gb-leitura-atual');
    ouvir().click();
    harness.detectChanges();
    expect(ouvir().textContent).toContain('Ouvir descrição');
  });
});
