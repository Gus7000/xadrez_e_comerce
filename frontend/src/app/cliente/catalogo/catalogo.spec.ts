import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Catalogo } from './catalogo';

const API = 'http://localhost:8080/cliente/jogo-xadrez';

function jogo(id: number, nome: string, preco: number, digital = false) {
  return {
    id, nome, preco, descricao: 'Conjunto.',
    kitPeca: { id, itens: [], fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
    tabuleiro: { id, tamanho: '45 cm', material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
    relogio: digital ? { id, modelo: 'R', dimensoes: '1', fabricante: { id: 1, nome: 'Gambito' }, imagens: null, relogioDigital: {} as never, relogioAnalogico: null } : null,
    imagemPrincipalUrl: null, galeria: [],
  };
}

describe('Catalogo', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'catalogo', component: Catalogo }])],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  async function abrir(url: string, dados = [jogo(1, 'Clássico Gambito', 499), jogo(2, 'Torneio Moderno', 799, true)]) {
    const comp = await harness.navigateByUrl(url, Catalogo);
    http.expectOne(API).flush(dados);
    harness.detectChanges();
    await harness.fixture.whenStable();
    return comp;
  }

  const cards = () => harness.routeNativeElement!.querySelectorAll('gb-card-produto');
  const texto = () => harness.routeNativeElement!.textContent ?? '';

  it('carrega a coleção e mostra fallback sem foto', async () => {
    await abrir('/catalogo');
    expect(cards().length).toBe(2);
    expect(harness.routeNativeElement!.querySelector('.sem-foto')).not.toBeNull();
  });

  it('URL → tela: ?q filtra e aparece como chip removível', async () => {
    await abrir('/catalogo?q=torneio');
    expect(cards().length).toBe(1);
    expect(texto()).toContain('Torneio Moderno');
    expect(harness.routeNativeElement!.querySelector('gb-chip')?.textContent).toContain('torneio');
  });

  it('abertura do header (?relogio=digital) vira o título', async () => {
    await abrir('/catalogo?relogio=digital');
    expect(cards().length).toBe(1);
    expect(harness.routeNativeElement!.querySelector('h1')?.textContent).toContain('Torneio');
  });

  it('tela → URL: atualizar leva o filtro para a query string', async () => {
    const comp = await abrir('/catalogo?q=rei');
    comp.atualizar({ relogio: ['sem'], ordem: 'menor' });
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/catalogo?q=rei&relogio=sem&ordem=menor');
  });

  it('limpar tudo zera os query params', async () => {
    const comp = await abrir('/catalogo?relogio=sem&min=10');
    comp.limparFiltros();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/catalogo');
  });

  it('nenhum resultado mostra estado vazio com "Limpar filtros"', async () => {
    await abrir('/catalogo?q=inexistente');
    expect(cards().length).toBe(0);
    expect(texto()).toContain('Nenhum conjunto com esses filtros.');
  });
});
