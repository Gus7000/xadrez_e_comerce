import { TestBed } from '@angular/core/testing';
import { CHAVE_INTRO_VISTA, IntroService } from './intro.service';
import { AcessibilidadeService } from '../../core/acessibilidade/acessibilidade.service';

describe('IntroService', () => {
  let service: IntroService;
  const matchMediaOriginal = window.matchMedia;

  /** Simula a preferência do sistema por movimento reduzido. */
  function reduzMovimento(ativo: boolean): void {
    window.matchMedia = ((consulta: string) => ({
      matches: ativo && consulta.includes('prefers-reduced-motion: reduce'),
      media: consulta,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
  }

  beforeEach(() => {
    sessionStorage.clear();
    reduzMovimento(false);
    TestBed.configureTestingModule({});
    service = TestBed.inject(IntroService);
  });

  afterEach(() => {
    sessionStorage.clear();
    window.matchMedia = matchMediaOriginal;
  });

  it('não vista: mostra a cena 3D', () => {
    expect(service.jaVista()).toBe(false);
    expect(service.modoInicial()).toBe('cena');
  });

  it('vista: não mostra nada na mesma sessão', () => {
    sessionStorage.setItem(CHAVE_INTRO_VISTA, '1');
    expect(service.jaVista()).toBe(true);
    expect(service.modoInicial()).toBe('nenhuma');
  });

  it('marcarVista() grava a chave gambito.intro.vista', () => {
    service.marcarVista();
    expect(sessionStorage.getItem('gambito.intro.vista')).toBe('1');
    expect(service.modoInicial()).toBe('nenhuma');
  });

  it('pular() conta como vista para o resto da sessão', () => {
    service.pular();
    expect(service.jaVista()).toBe(true);
    expect(service.modoInicial()).toBe('nenhuma');
  });

  it('reduced motion: mostra a logo estática em vez da cena', () => {
    reduzMovimento(true);
    expect(service.reduzMovimento()).toBe(true);
    expect(service.modoInicial()).toBe('estatica');
  });

  it('"Pausar animações" do painel de acessibilidade: logo estática, mesmo sem reduced motion no sistema', () => {
    TestBed.inject(AcessibilidadeService).definir('pausarAnimacoes', true);
    expect(service.reduzMovimento()).toBe(true);
    expect(service.modoInicial()).toBe('estatica');
    TestBed.inject(AcessibilidadeService).restaurar();
  });

  it('reduced motion com a intro já vista: não mostra nada', () => {
    reduzMovimento(true);
    sessionStorage.setItem(CHAVE_INTRO_VISTA, '1');
    expect(service.modoInicial()).toBe('nenhuma');
  });

  it('storage bloqueado: não quebra e mostra a intro', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(() => service.marcarVista()).not.toThrow();
    expect(service.modoInicial()).toBe('cena');
    getItem.mockRestore();
    setItem.mockRestore();
  });
});
