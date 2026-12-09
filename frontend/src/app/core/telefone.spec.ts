import { digitosTelefone, formatarTelefone } from './telefone';

describe('telefone', () => {
  it('mesma máscara para o valor da API, com ou sem pontuação', () => {
    expect(formatarTelefone('63984439732')).toBe('(63) 98443-9732');
    expect(formatarTelefone('(63) 98443-9732')).toBe('(63) 98443-9732');
    expect(formatarTelefone('6332151234')).toBe('(63) 3215-1234');
    expect(formatarTelefone(null)).toBe('');
  });

  it('máscara progressiva ao digitar', () => {
    expect(formatarTelefone('6')).toBe('(6');
    expect(formatarTelefone('639')).toBe('(63) 9');
    expect(formatarTelefone('6398443')).toBe('(63) 9844-3');
    expect(formatarTelefone('639844397321')).toBe('(63) 98443-9732');
    expect(digitosTelefone('(63) 98443-9732')).toBe('63984439732');
  });
});
