import { TestBed } from '@angular/core/testing';
import { CHAVE_CARRINHO, CarrinhoService, QUANTIDADE_MAXIMA } from './carrinho.service';

describe('CarrinhoService', () => {
  beforeEach(() => localStorage.clear());

  const criar = () => TestBed.inject(CarrinhoService);

  it('adiciona, soma quantidades do mesmo conjunto e grava só jogoId e quantidade', () => {
    const carrinho = criar();
    carrinho.adicionar(3);
    carrinho.adicionar(3, 2);
    carrinho.adicionar(7);
    expect(carrinho.itens()).toEqual([{ jogoId: 3, quantidade: 3 }, { jogoId: 7, quantidade: 1 }]);
    expect(carrinho.totalUnidades()).toBe(4);
    expect(JSON.parse(localStorage.getItem(CHAVE_CARRINHO)!)).toEqual([{ jogoId: 3, quantidade: 3 }, { jogoId: 7, quantidade: 1 }]);
  });

  it('alterar para zero remove; quantidade é limitada', () => {
    const carrinho = criar();
    carrinho.adicionar(1);
    carrinho.alterarQuantidade(1, 500);
    expect(carrinho.quantidadeDe(1)).toBe(QUANTIDADE_MAXIMA);
    carrinho.alterarQuantidade(1, 0);
    expect(carrinho.itens()).toEqual([]);
  });

  it('substitui o carrinho e soma linhas repetidas do mesmo conjunto', () => {
    const carrinho = criar();
    carrinho.adicionar(9, 3);

    carrinho.substituir([
      { jogoId: 2, quantidade: 1 },
      { jogoId: 2, quantidade: 2 },
      { jogoId: 5, quantidade: 4 },
    ]);

    expect(carrinho.itens()).toEqual([
      { jogoId: 2, quantidade: 3 },
      { jogoId: 5, quantidade: 4 },
    ]);
    expect(JSON.parse(localStorage.getItem(CHAVE_CARRINHO)!)).toEqual(carrinho.itens());
  });

  it('descarta dados inválidos do localStorage', () => {
    localStorage.setItem(CHAVE_CARRINHO, JSON.stringify([{ jogoId: 2, quantidade: 1 }, { jogoId: 'x', quantidade: 1 }, { jogoId: 4, quantidade: -2 }, null]));
    expect(criar().itens()).toEqual([{ jogoId: 2, quantidade: 1 }]);
  });

  it('JSON corrompido vira carrinho vazio', () => {
    localStorage.setItem(CHAVE_CARRINHO, '{nao é json');
    expect(criar().itens()).toEqual([]);
  });
});

describe('CarrinhoService com estoque', () => {
  beforeEach(() => localStorage.clear());

  it('não passa do estoque e não adiciona esgotado', () => {
    const carrinho = TestBed.inject(CarrinhoService);
    expect(carrinho.adicionar(1, 5, 3)).toBe(3);
    expect(carrinho.adicionar(1, 1, 3)).toBe(3);
    expect(carrinho.adicionar(2, 1, 0)).toBe(0);
    expect(carrinho.itens()).toEqual([{ jogoId: 1, quantidade: 3 }]);
    carrinho.alterarQuantidade(1, 10, 2);
    expect(carrinho.quantidadeDe(1)).toBe(2);
  });
});
