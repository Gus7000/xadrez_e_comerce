import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Cabecalho } from './cabecalho';
import { margemFaixaDoTopo } from './topo';

/** IntersectionObserver controlável: o teste decide quando o alvo está sob o header. */
class IOFalso {
  static ultimo: IOFalso | null = null;
  alvos: Element[] = [];
  constructor(readonly callback: IntersectionObserverCallback, readonly opcoes?: IntersectionObserverInit) { IOFalso.ultimo = this; }
  observe(el: Element) { this.alvos.push(el); }
  disconnect() { this.alvos = []; }
  unobserve() {}
  takeRecords() { return []; }
  emitir(cruzando: boolean) {
    this.callback([{ isIntersecting: cruzando } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

@Component({
  imports: [Cabecalho],
  template: `<div #s></div><gb-cabecalho [sentinela]="s" />`,
})
class Hospedeiro {}

describe('Cabecalho', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  const original = globalThis.IntersectionObserver;

  beforeEach(async () => {
    globalThis.IntersectionObserver = IOFalso as unknown as typeof IntersectionObserver;
    await TestBed.configureTestingModule({
      imports: [Hospedeiro],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => null, isAdmin: () => false, login: vi.fn(), sessao: signal(null) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(Hospedeiro);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => { globalThis.IntersectionObserver = original; localStorage.clear(); });

  const header = () => fixture.nativeElement.querySelector('gb-cabecalho') as HTMLElement;

  it('fica transparente sobre o topo e sólido ao rolar', () => {
    expect(IOFalso.ultimo?.opcoes?.rootMargin).toMatch(/^-\d+px 0px -\d+px 0px$/);
    IOFalso.ultimo!.emitir(true);
    fixture.detectChanges();
    expect(header().classList).not.toContain('solido');
    IOFalso.ultimo!.emitir(false);
    fixture.detectChanges();
    expect(header().classList).toContain('solido');
  });

  it('menu mobile abre como diálogo e Esc fecha devolvendo o foco', async () => {
    const botao = header().querySelector<HTMLButtonElement>('button[aria-controls="gb-menu"]')!;
    botao.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const menu = header().querySelector('gb-menu-mobile')!;
    expect(menu.getAttribute('role')).toBe('dialog');
    expect(botao.getAttribute('aria-expanded')).toBe('true');
    expect(document.documentElement.classList).toContain('gb-sem-rolagem');
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(botao.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(botao);
    expect(document.documentElement.classList).not.toContain('gb-sem-rolagem');
  });
});

describe('margemFaixaDoTopo', () => {
  it('observa só a faixa de 2px logo abaixo do header', () => {
    expect(margemFaixaDoTopo(76, 900)).toBe('-76px 0px -822px 0px');
    expect(margemFaixaDoTopo(68, 50)).toBe('-68px 0px -0px 0px');
  });
});
