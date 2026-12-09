import { avisoLinha } from './carrinho';

describe('aviso de estoque na linha do carrinho', () => {
  it('só aparece quando a quantidade passa do estoque', () => {
    expect(avisoLinha(2, 5)).toBeNull();
    expect(avisoLinha(2, undefined)).toBeNull();
    expect(avisoLinha(1, 0)).toContain('Esgotado');
    expect(avisoLinha(3, 1)).toContain('Só resta 1 unidade');
    expect(avisoLinha(4, 2)).toContain('Só restam 2 unidades');
  });
});
