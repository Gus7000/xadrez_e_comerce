import { convertToParamMap } from '@angular/router';
import { JogoCliente } from '../../models/cliente.model';
import { FILTROS_VAZIOS, contarAtivos, filtrar, lerFiltros, opcoes, paraParams } from './filtros';

function jogo(id: number, nome: string, preco: number, extra: { material?: string; tamanho?: string; relogio?: 'digital' | 'analogico' | null; pecas?: string; fab?: string } = {}): JogoCliente {
  const fab = { id: 1, nome: extra.fab ?? 'Gambito' };
  return {
    id, nome, preco, descricao: `Descrição de ${nome}`,
    kitPeca: { id, fabricante: fab, imagens: null, itens: [{ id, quantidade: 1, peca: { id, tipo: 'Rei', cor: 'Preto', material: { id: 1, nome: extra.pecas ?? 'madeira' } } }] },
    tabuleiro: { id, tamanho: extra.tamanho ?? '45 cm', material: { id: 1, nome: extra.material ?? 'Madeira' }, fabricante: fab, imagens: null },
    relogio: extra.relogio
      ? { id, modelo: 'R', dimensoes: '1x1', fabricante: fab, imagens: null, relogioDigital: extra.relogio === 'digital' ? ({} as never) : null, relogioAnalogico: extra.relogio === 'analogico' ? ({} as never) : null }
      : null,
    imagemPrincipalUrl: null, galeria: [],
  };
}

const jogos = [
  jogo(1, 'Básico', 299.9, { material: 'Vidro', tamanho: '40 cm' }),
  jogo(2, 'Clássico', 449.9, { relogio: 'digital', pecas: 'resina' }),
  jogo(3, 'Premium', 899.9, { material: 'Mármore', relogio: 'analogico', fab: 'Gabriel' }),
];

describe('filtros do catálogo: URL ↔ estado', () => {
  it('lê todos os parâmetros, inclusive repetidos', () => {
    const f = lerFiltros(convertToParamMap({ q: ' torneio ', relogio: ['sem', 'digital'], material: 'Madeira', min: '100', max: '500', ordem: 'maior' }));
    expect(f).toEqual({ ...FILTROS_VAZIOS, q: 'torneio', relogio: ['sem', 'digital'], material: ['Madeira'], min: 100, max: 500, ordem: 'maior' });
    expect(contarAtivos(f)).toBe(6);
  });

  it('ignora valores inválidos e inverte faixa de preço trocada', () => {
    const f = lerFiltros(convertToParamMap({ relogio: ['xyz', 'sem', 'sem'], min: '900', max: '100', ordem: 'aleatoria' }));
    expect(f.relogio).toEqual(['sem']);
    expect([f.min, f.max]).toEqual([100, 900]);
    expect(f.ordem).toBe('nome');
    expect(lerFiltros(convertToParamMap({ min: '-5', max: 'abc' }))).toEqual(FILTROS_VAZIOS);
  });

  it('estado → URL: padrões saem da URL e a volta reproduz o mesmo estado', () => {
    expect(paraParams(FILTROS_VAZIOS)).toEqual({ q: null, relogio: null, material: null, tamanho: null, pecas: null, fabricante: null, min: null, max: null, ordem: null });
    const f = { ...FILTROS_VAZIOS, q: 'rei', pecas: ['resina'], min: 10, ordem: 'menor' as const };
    const params = Object.fromEntries(Object.entries(paraParams(f)).filter(([, v]) => v !== null).map(([k, v]) => [k, Array.isArray(v) ? v : String(v)]));
    expect(lerFiltros(convertToParamMap(params))).toEqual(f);
  });
});

describe('filtros do catálogo: aplicação', () => {
  it('OU dentro da faceta, E entre facetas', () => {
    const r = (q: Record<string, string | string[]>) => filtrar(jogos, lerFiltros(convertToParamMap(q))).map((j) => j.id);
    expect(r({ relogio: ['sem', 'digital'] })).toEqual([1, 2]);
    expect(r({ relogio: 'com' })).toEqual([2, 3]);
    expect(r({ relogio: ['sem', 'digital'], material: 'madeira' })).toEqual([2]);
    expect(r({ fabricante: 'gabriel' })).toEqual([3]);
    expect(r({ pecas: 'Resina' })).toEqual([2]);
    expect(r({ min: '300', max: '900' })).toEqual([2, 3]);
    expect(r({ q: 'premium' })).toEqual([3]);
    expect(r({ ordem: 'maior' })).toEqual([3, 2, 1]);
  });

  it('contagem de cada opção considera os outros filtros, não a própria faceta', () => {
    const o = opcoes(jogos, lerFiltros(convertToParamMap({ relogio: 'sem', material: 'Vidro' })));
    expect(o.relogio.map((x) => [x.valor, x.contagem])).toEqual([['sem', 1], ['analogico', 0], ['digital', 0]]);
    expect(o.material.find((x) => x.valor === 'Madeira')?.contagem).toBe(0);
    expect(o.material.find((x) => x.valor === 'Vidro')?.contagem).toBe(1);
  });
});
