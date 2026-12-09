import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Logo, VarianteLogo } from './logo';
import { pawnSvgPath } from './pawn-profile';

describe('Logo (app-logo)', () => {
  let fixture: ComponentFixture<Logo>;
  let host: HTMLElement;

  async function render(variant?: VarianteLogo, subtitulo?: string): Promise<void> {
    if (variant) fixture.componentRef.setInput('variant', variant);
    if (subtitulo !== undefined) fixture.componentRef.setInput('subtitulo', subtitulo);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const texto = () => host.textContent?.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Logo] }).compileComponents();
    fixture = TestBed.createComponent(Logo);
    host = fixture.nativeElement;
  });

  it('é uma imagem acessível com aria-label "Gambito Store"', async () => {
    await render();
    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('Gambito Store');
  });

  it('completa (padrão): GAMB + peão + TO e a linha "Store"', async () => {
    await render();
    expect(host.classList).toContain('logo-completa');
    expect(host.querySelector('.nome')?.textContent).toBe('GAMBTO');
    expect(host.querySelector('.nome svg.peao')).not.toBeNull();
    expect(host.querySelector('.sub')?.textContent?.trim()).toBe('Store');
  });

  it('compacta: só GAMB♟TO, sem linha de baixo', async () => {
    await render('compacta');
    expect(host.classList).toContain('logo-compacta');
    expect(host.querySelector('.nome svg.peao')).not.toBeNull();
    expect(host.querySelector('.sub')).toBeNull();
  });

  it('icone: só o peão, sem texto', async () => {
    await render('icone');
    expect(host.classList).toContain('logo-icone');
    expect(host.querySelectorAll('svg.peao').length).toBe(1);
    expect(host.querySelector('.nome')).toBeNull();
    expect(texto()).toBe('');
  });

  it('o SVG do peão é decorativo (aria-hidden) e usa o perfil compartilhado', async () => {
    for (const variant of ['completa', 'compacta', 'icone'] as const) {
      await render(variant);
      const svg = host.querySelector('svg.peao')!;
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('focusable')).toBe('false');
      expect(svg.querySelector('path')?.getAttribute('d')).toBe(pawnSvgPath(100));
    }
  });

  it('subtitulo substitui "Store" (ex.: painel administrativo)', async () => {
    await render('completa', 'Painel administrativo');
    expect(host.querySelector('.sub')?.textContent?.trim()).toBe('Painel administrativo');
    expect(host.getAttribute('aria-label')).toBe('Gambito Store');
  });

  it('subtitulo também aparece na compacta quando informado', async () => {
    await render('compacta', 'Painel administrativo');
    expect(host.querySelector('.sub')?.textContent?.trim()).toBe('Painel administrativo');
  });
});
