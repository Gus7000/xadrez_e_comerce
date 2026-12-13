import { JogoCliente } from '../../models/cliente.model';
import { avisoEstoque, rotuloRelogio } from '../../shared/ui';
import { agruparKit, totalPorCor } from './ficha';

/** "1.299 reais e 90 centavos": por extenso, porque nem toda voz lê "R$ 1.299,90" direito. */
export function precoFalado(valor: number): string {
  const centavosTotal = Math.round(valor * 100);
  const reais = Math.trunc(centavosTotal / 100);
  const centavos = centavosTotal % 100;
  const parteReais = `${reais.toLocaleString('pt-BR')} ${reais === 1 ? 'real' : 'reais'}`;
  if (!centavos) return parteReais;
  const parteCentavos = `${centavos} ${centavos === 1 ? 'centavo' : 'centavos'}`;
  return reais ? `${parteReais} e ${parteCentavos}` : parteCentavos;
}

/** "branca" → "brancas" (a API manda a cor no singular); termina em consoante, fica como está. */
function pluralCor(cor: string, n: number): string {
  const c = cor.trim().toLowerCase();
  return n > 1 && /[aeiou]$/.test(c) ? `${c}s` : c;
}

/**
 * Frase do botão "Ouvir descrição" da página do conjunto: nome, preço, peças, tabuleiro,
 * relógio, estoque e nota média. Só usa o que a API mandou (nada estimado ou inventado).
 */
export function descricaoFalada(jogo: JogoCliente): string {
  const frases: string[] = [`${jogo.nome}.`, `Preço: ${precoFalado(jogo.preco)}.`];

  const kit = agruparKit(jogo.kitPeca?.itens ?? []);
  const total = kit.reduce((n, g) => n + g.total, 0);
  if (total) {
    const cores = totalPorCor(kit).map((c) => `${c.quantidade} ${pluralCor(c.cor, c.quantidade)}`).join(' e ');
    frases.push(`Peças: ${total} ${total === 1 ? 'peça' : 'peças'}${cores ? `, ${cores}` : ''}, de ${jogo.kitPeca.fabricante.nome}.`);
  }

  const t = jogo.tabuleiro;
  if (t) frases.push(`Tabuleiro de ${t.material.nome.toLowerCase()}, tamanho ${t.tamanho}, de ${t.fabricante.nome}.`);

  if (jogo.relogio) frases.push(`${rotuloRelogio(jogo)}: modelo ${jogo.relogio.modelo}, de ${jogo.relogio.fabricante.nome}.`);
  else frases.push('Sem relógio.');

  const estoque = avisoEstoque(jogo.estoqueDisponivel);
  if (estoque) frases.push(estoque.esgotado ? 'Esgotado no momento.' : `Estoque: ${estoque.texto.toLowerCase()}.`);
  else if (jogo.estoqueDisponivel != null) frases.push('Disponível em estoque.');

  const n = jogo.totalAvaliacoes ?? 0;
  if (n && jogo.mediaAvaliacoes != null) {
    const media = jogo.mediaAvaliacoes.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    frases.push(`Nota média: ${media} de 5, em ${n} ${n === 1 ? 'avaliação' : 'avaliações'}.`);
  } else {
    frases.push('Ainda sem avaliações.');
  }
  return frases.join(' ');
}
