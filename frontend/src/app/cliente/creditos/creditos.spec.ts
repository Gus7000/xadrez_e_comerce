import { TestBed } from '@angular/core/testing';
import { Creditos } from './creditos';
import { CREDITOS_EDITORIAL, CREDITOS_PRODUTO } from './creditos.data';

describe('Creditos', () => {
  it('lista toda foto com autor, link do original e licença; CC BY sempre com link da licença', () => {
    for (const c of [...CREDITOS_PRODUTO, ...CREDITOS_EDITORIAL]) {
      expect(c.autor).toBeTruthy();
      expect(c.origemUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(c.licenca).toMatch(/^(CC0|CC BY \d\.\d|Domínio público)$/);
      if (c.licenca.startsWith('CC')) expect(c.licencaUrl).toMatch(/^https:\/\/creativecommons\.org\//);
    }
  });

  it('renderiza um item por foto, com os links', async () => {
    const f = TestBed.createComponent(Creditos);
    await f.whenStable();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelectorAll('li.item').length).toBe(CREDITOS_PRODUTO.length + CREDITOS_EDITORIAL.length);
    const link = el.querySelector<HTMLAnchorElement>('li.item a')!;
    expect(link.href).toBe(CREDITOS_PRODUTO[0].origemUrl);
    expect(link.rel).toContain('noopener');
    expect(el.querySelector('h1')?.textContent).toContain('Créditos das');
  });
});
