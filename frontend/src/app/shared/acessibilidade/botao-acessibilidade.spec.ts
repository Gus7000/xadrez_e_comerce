import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ATRIBUTOS_A11Y } from '../../core/acessibilidade/acessibilidade.service';
import { TIMEOUT_AXE, violacoesAxeEmCadaContraste } from '../../../testing/axe';
import { BotaoAcessibilidade } from './botao-acessibilidade';

vi.setConfig({ testTimeout: TIMEOUT_AXE });

@Component({ imports: [BotaoAcessibilidade], template: '<main><p>Conteúdo</p></main><gb-acessibilidade />' })
class Casca {}

class FalaFalsa { onend: (() => void) | null = null; onerror = null; voice = null; lang = ''; rate = 1; constructor(public text: string) {} }
const synthComVoz = {
  getVoices: () => [{ lang: 'pt-BR', name: 'Luciana', default: true, localService: true }],
  speak: vi.fn(), cancel: vi.fn(), addEventListener: () => undefined, removeEventListener: () => undefined,
};

describe('Botão e painel de acessibilidade', () => {
  let fixture: ComponentFixture<Casca>;
  const html = () => document.documentElement;
  const botao = () => fixture.nativeElement.querySelector('gb-acessibilidade button') as HTMLButtonElement;
  const painel = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const botaoComTexto = (texto: string) =>
    [...(painel()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].find((b) => b.textContent?.trim().includes(texto));

  async function criar(): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(Casca);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function estabilizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    for (const a of ATRIBUTOS_A11Y) html().removeAttribute(`data-${a}`);
  });

  afterEach(() => {
    fixture?.destroy();
    vi.unstubAllGlobals();
    localStorage.clear();
    for (const a of ATRIBUTOS_A11Y) html().removeAttribute(`data-${a}`);
  });

  it('botão com rótulo "Acessibilidade", atalho anunciado e sem nenhum atributo no <html>', async () => {
    await criar();
    expect(botao().getAttribute('aria-label')).toBe('Acessibilidade');
    expect(botao().getAttribute('aria-haspopup')).toBe('dialog');
    expect(botao().getAttribute('aria-keyshortcuts')).toBe('Alt+A');
    expect(botao().getAttribute('aria-expanded')).toBe('false');
    expect(ATRIBUTOS_A11Y.some((a) => html().hasAttribute(`data-${a}`))).toBe(false);
  });

  it('abre um diálogo com título, foco dentro; Esc fecha e devolve o foco ao botão', async () => {
    await criar();
    botao().click();
    await estabilizar();
    const dialogo = painel()!;
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(dialogo.getAttribute('aria-labelledby')!)!.textContent).toBe('Acessibilidade');
    expect(botao().getAttribute('aria-expanded')).toBe('true');
    expect(dialogo.contains(document.activeElement)).toBe(true);

    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await estabilizar();
    expect(painel()).toBeNull();
    expect(document.activeElement).toBe(botao());
  });

  it('Alt+A abre e fecha o painel', async () => {
    await criar();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true, bubbles: true }));
    await estabilizar();
    expect(painel()).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', altKey: true, bubbles: true }));
    await estabilizar();
    expect(painel()).toBeNull();
  });

  it('os controles ligam as opções no <html>; "Restaurar padrão" volta ao visual padrão', async () => {
    await criar();
    botao().click();
    await estabilizar();
    const toggle200 = [...painel()!.querySelectorAll<HTMLButtonElement>('mat-button-toggle button')].find((b) => b.textContent?.includes('200%'))!;
    toggle200.click();
    const cinza = [...painel()!.querySelectorAll('mat-slide-toggle')].find((t) => t.textContent?.includes('Tons de cinza'))!;
    cinza.querySelector<HTMLButtonElement>('button')!.click();
    await estabilizar();
    expect(html().getAttribute('data-texto')).toBe('200');
    expect(html().getAttribute('data-cinza')).toBe('ativo');

    botaoComTexto('Restaurar padrão')!.click();
    await estabilizar();
    expect(ATRIBUTOS_A11Y.some((a) => html().hasAttribute(`data-${a}`))).toBe(false);
  });

  it('sem suporte a voz, a seção "Ouvir o texto" não aparece', async () => {
    await criar();
    botao().click();
    await estabilizar();
    expect(painel()!.textContent).not.toContain('Ouvir o texto');
  });

  it('com suporte a voz, mostra "Ouvir o texto" e "Ler esta página" fala o <main>', async () => {
    vi.stubGlobal('speechSynthesis', synthComVoz);
    vi.stubGlobal('SpeechSynthesisUtterance', FalaFalsa);
    await criar();
    botao().click();
    await estabilizar();
    expect(painel()!.textContent).toContain('Ouvir o texto');
    botaoComTexto('Ler esta página')!.click();
    expect(synthComVoz.speak).toHaveBeenCalled();
    expect((synthComVoz.speak.mock.calls.at(-1)![0] as FalaFalsa).text).toBe('Conteúdo');
  });

  it('painel sem violações de acessibilidade (axe) em cada modo de contraste', async () => {
    await criar();
    botao().click();
    await estabilizar();
    expect(await violacoesAxeEmCadaContraste(painel()!)).toEqual([]);
  });
});
