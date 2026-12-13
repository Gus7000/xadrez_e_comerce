import { JogoCliente } from '../../models/cliente.model';
import { descricaoFalada, precoFalado } from './descricao-falada';

function jogo(extra: Partial<JogoCliente> = {}): JogoCliente {
  return {
    id: 1, nome: 'Clássico Staunton', preco: 1299.9, descricao: 'Conjunto.', estoqueDisponivel: 2,
    kitPeca: {
      id: 1, fabricante: { id: 1, nome: 'Casa do Xadrez' }, imagens: null,
      itens: [
        { id: 1, quantidade: 8, peca: { id: 1, tipo: 'peao', cor: 'Branca' } },
        { id: 2, quantidade: 8, peca: { id: 2, tipo: 'peao', cor: 'Preta' } },
      ],
    } as JogoCliente['kitPeca'],
    tabuleiro: { id: 1, tamanho: '50 x 50 cm', material: { id: 1, nome: 'Madeira' }, fabricante: { id: 2, nome: 'Tábua' }, imagens: null },
    relogio: {
      id: 1, modelo: 'DGT 2010', dimensoes: '18 cm', fabricante: { id: 3, nome: 'DGT' }, imagens: null, relogioAnalogico: null,
      relogioDigital: { incremento: 2, displayDuplo: true, temBuzzer: false, modoTempo: null },
    },
    imagemPrincipalUrl: null, galeria: [], mediaAvaliacoes: 4.5, totalAvaliacoes: 12,
    ...extra,
  };
}

describe('descrição falada do conjunto', () => {
  it('preço por extenso', () => {
    expect(precoFalado(1299.9)).toBe('1.299 reais e 90 centavos');
    expect(precoFalado(1)).toBe('1 real');
    expect(precoFalado(0.5)).toBe('50 centavos');
  });

  it('monta nome, preço, peças, tabuleiro, relógio, estoque e nota, nessa ordem', () => {
    expect(descricaoFalada(jogo())).toBe(
      'Clássico Staunton. Preço: 1.299 reais e 90 centavos. Peças: 16 peças, 8 brancas e 8 pretas, de Casa do Xadrez. ' +
      'Tabuleiro de madeira, tamanho 50 x 50 cm, de Tábua. Relógio digital: modelo DGT 2010, de DGT. ' +
      'Estoque: últimas 2 unidades. Nota média: 4,5 de 5, em 12 avaliações.',
    );
  });

  it('sem relógio, esgotado e sem avaliações', () => {
    const texto = descricaoFalada(jogo({ relogio: null, estoqueDisponivel: 0, mediaAvaliacoes: null, totalAvaliacoes: 0 }));
    expect(texto).toContain('Sem relógio.');
    expect(texto).toContain('Esgotado no momento.');
    expect(texto).toContain('Ainda sem avaliações.');
  });

  it('estoque folgado diz "disponível"; sem o campo, não fala de estoque', () => {
    expect(descricaoFalada(jogo({ estoqueDisponivel: 10 }))).toContain('Disponível em estoque.');
    expect(descricaoFalada(jogo({ estoqueDisponivel: undefined }))).not.toMatch(/estoque|Esgotado/i);
  });
});
