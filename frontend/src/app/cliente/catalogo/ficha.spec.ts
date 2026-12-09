import { ItemKitCliente, JogoCliente } from '../../models/cliente.model';
import { agruparKit, relacionados, totalPorCor } from './ficha';

const item = (tipo: string, cor: string, quantidade: number, alturaCm = 5): ItemKitCliente =>
  ({ id: 0, quantidade, peca: { id: 0, tipo, cor, alturaCm, diametroCm: 3 } }) as ItemKitCliente;

const jogo = (id: number, material: string, relogio: 'digital' | 'analogico' | null, estoque = 5) => ({
  id, nome: `J${id}`, preco: 1, descricao: '', estoqueDisponivel: estoque,
  tabuleiro: { material: { id: 1, nome: material } },
  relogio: relogio ? { relogioDigital: relogio === 'digital' ? {} : null, relogioAnalogico: relogio === 'analogico' ? {} : null } : null,
}) as unknown as JogoCliente;

describe('ficha do conjunto', () => {
  it('agrupa as peças por tipo (ordem do xadrez) e por cor', () => {
    const grupos = agruparKit([item('Peao', 'Preto', 8), item('Rei', 'Branco', 1), item('Peao', 'Branco', 8), item('Rei', 'Preto', 1)]);
    expect(grupos.map((g) => g.tipo)).toEqual(['Rei', 'Peão']);
    expect(grupos[1].cores).toEqual([{ cor: 'Preto', quantidade: 8 }, { cor: 'Branco', quantidade: 8 }]);
    expect(grupos[1].total).toBe(16);
    expect(totalPorCor(grupos)).toEqual([{ cor: 'Branco', quantidade: 9 }, { cor: 'Preto', quantidade: 9 }]);
  });

  it('relacionados: mesma abertura ou mesmo material, sem o próprio, os dois critérios primeiro', () => {
    const atual = jogo(1, 'Madeira', 'digital');
    const todos = [atual, jogo(2, 'Vidro', null), jogo(3, 'madeira', null), jogo(4, 'Madeira', 'digital'), jogo(5, 'Vidro', 'digital')];
    expect(relacionados(atual, todos).map((j) => j.id)).toEqual([4, 5, 3]);
  });
});
