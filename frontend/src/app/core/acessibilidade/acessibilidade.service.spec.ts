import { TestBed } from '@angular/core/testing';
import { ATRIBUTOS_A11Y, AcessibilidadeService, CHAVE_A11Y, movimentoReduzido } from './acessibilidade.service';

/** Simula as preferências do sistema (media queries). */
function sistema(ativas: string[]): void {
  window.matchMedia = ((consulta: string) => ({
    matches: ativas.some((a) => consulta.includes(a)),
    media: consulta, onchange: null,
    addListener: () => undefined, removeListener: () => undefined,
    addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

const html = () => document.documentElement;
const atributos = () => ATRIBUTOS_A11Y.filter((a) => html().hasAttribute(`data-${a}`)).map((a) => `${a}=${html().getAttribute(`data-${a}`)}`);

describe('AcessibilidadeService', () => {
  const matchMediaOriginal = window.matchMedia;

  function criar(): AcessibilidadeService {
    TestBed.configureTestingModule({});
    return TestBed.inject(AcessibilidadeService);
  }

  beforeEach(() => {
    localStorage.clear();
    for (const a of ATRIBUTOS_A11Y) html().removeAttribute(`data-${a}`);
    sistema([]);
  });

  afterEach(() => {
    localStorage.clear();
    for (const a of ATRIBUTOS_A11Y) html().removeAttribute(`data-${a}`);
    window.matchMedia = matchMediaOriginal;
    vi.restoreAllMocks();
  });

  it('sem nenhuma opção ligada, o <html> fica sem os atributos e nada é gravado', () => {
    const s = criar();
    expect(atributos()).toEqual([]);
    expect(s.alterado()).toBe(false);
    expect(localStorage.getItem(CHAVE_A11Y)).toBeNull();
  });

  it('aplica cada opção como data-* no <html>', () => {
    const s = criar();
    s.definir('texto', 150);
    s.definir('espacamento', true);
    s.definir('contraste', 'alto-escuro');
    s.definir('fonteLegivel', true);
    s.definir('destacarLinks', true);
    s.definir('cinza', true);
    s.definir('pausarAnimacoes', true);
    expect(atributos()).toEqual([
      'texto=150', 'espacamento=amplo', 'contraste=alto-escuro', 'fonte=legivel', 'links=destacados', 'cinza=ativo', 'movimento=reduzido',
    ]);
    expect(s.alterado()).toBe(true);
  });

  it('voltar uma opção ao padrão tira o atributo (100% não marca data-texto)', () => {
    const s = criar();
    s.definir('texto', 200);
    s.definir('texto', 100);
    s.definir('contraste', 'alto-claro');
    s.definir('contraste', 'padrao');
    expect(atributos()).toEqual([]);
  });

  it('persiste no localStorage e outra instância (nova visita) restaura', () => {
    const s = criar();
    s.definir('texto', 125);
    s.definir('contraste', 'alto-claro');
    expect(JSON.parse(localStorage.getItem(CHAVE_A11Y)!)).toEqual({ texto: '125', contraste: 'alto-claro' });

    for (const a of ATRIBUTOS_A11Y) html().removeAttribute(`data-${a}`);
    TestBed.resetTestingModule();
    const nova = criar();
    expect(nova.texto()).toBe(125);
    expect(nova.contraste()).toBe('alto-claro');
    expect(atributos()).toEqual(['texto=125', 'contraste=alto-claro']);
  });

  it('"Restaurar padrão" limpa atributos e o localStorage', () => {
    const s = criar();
    s.definir('cinza', true);
    s.definir('texto', 200);
    s.restaurar();
    expect(atributos()).toEqual([]);
    expect(localStorage.getItem(CHAVE_A11Y)).toBeNull();
    expect(s.alterado()).toBe(false);
  });

  it('respeita o sistema: prefers-contrast e prefers-reduced-motion já vêm ligados', () => {
    sistema(['prefers-contrast: more', 'prefers-reduced-motion: reduce']);
    const s = criar();
    expect(s.contraste()).toBe('alto-claro');
    expect(s.pausarAnimacoes()).toBe(true);
    expect(atributos()).toEqual(['contraste=alto-claro', 'movimento=reduzido']);
  });

  it('prefers-contrast com tema escuro do sistema escolhe o alto contraste escuro', () => {
    sistema(['prefers-contrast: more', 'prefers-color-scheme: dark']);
    expect(criar().contraste()).toBe('alto-escuro');
  });

  it('a escolha salva vale mais que o sistema; restaurar volta ao sistema', () => {
    sistema(['prefers-reduced-motion: reduce']);
    localStorage.setItem(CHAVE_A11Y, JSON.stringify({ texto: '125' }));
    const s = criar();
    expect(s.pausarAnimacoes()).toBe(false);
    s.restaurar();
    expect(s.pausarAnimacoes()).toBe(true);
    expect(atributos()).toEqual(['movimento=reduzido']);
  });

  it('com forced-colors (alto contraste do Windows) não aplica a paleta', () => {
    sistema(['forced-colors: active']);
    const s = criar();
    s.definir('contraste', 'alto-escuro');
    expect(s.coresDoSistema()).toBe(true);
    expect(html().hasAttribute('data-contraste')).toBe(false);
  });

  it('storage bloqueado não quebra: aplica na página e segue sem gravar', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('SecurityError'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('SecurityError'); });
    const s = criar();
    expect(() => s.definir('cinza', true)).not.toThrow();
    expect(atributos()).toEqual(['cinza=ativo']);
    expect(() => s.restaurar()).not.toThrow();
    expect(atributos()).toEqual([]);
  });

  it('valor salvo inválido ou corrompido cai no padrão', () => {
    localStorage.setItem(CHAVE_A11Y, '{quebrado');
    expect(criar().alterado()).toBe(false);
    TestBed.resetTestingModule();
    localStorage.setItem(CHAVE_A11Y, JSON.stringify({ texto: '300', contraste: 'neon' }));
    const s = criar();
    expect(s.texto()).toBe(100);
    expect(s.contraste()).toBe('padrao');
  });

  it('movimentoReduzido() considera a opção do painel e o sistema', () => {
    expect(movimentoReduzido(document)).toBe(false);
    html().setAttribute('data-movimento', 'reduzido');
    expect(movimentoReduzido(document)).toBe(true);
    html().removeAttribute('data-movimento');
    sistema(['prefers-reduced-motion: reduce']);
    expect(movimentoReduzido(document)).toBe(true);
  });
});
