import { AMBIENTES, FOTO_ABERTURA, FOTOS_ABERTURAS, srcDe, srcsetDe } from './editorial';
import { SECOES } from '../layout/secoes';

describe('editorial', () => {
  it('monta src (menor largura) e srcset com as 2 larguras', () => {
    expect(srcDe(FOTO_ABERTURA)).toBe('/editorial/abertura-900.webp');
    expect(srcsetDe(FOTO_ABERTURA)).toBe('/editorial/abertura-900.webp 900w, /editorial/abertura-1600.webp 1600w');
  });

  it('tem foto para cada abertura de SECOES', () => {
    for (const s of SECOES.filter((x) => x.params)) expect(FOTOS_ABERTURAS[s.rotulo]).toBeTruthy();
  });

  it('toda foto da faixa tem texto alternativo, legenda e crédito', () => {
    expect(AMBIENTES.length).toBeGreaterThanOrEqual(4);
    for (const a of AMBIENTES) {
      expect(a.alt.length).toBeGreaterThan(10);
      expect(a.legenda).toBeTruthy();
      expect(a.credito).toMatch(/CC0|CC BY|domínio público/);
    }
  });
});
