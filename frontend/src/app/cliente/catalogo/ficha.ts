import { ItemKitCliente, JogoCliente } from '../../models/cliente.model';
import { relogioDe } from './filtros';

/** Ordem tradicional das peças; tipos desconhecidos vão para o fim, na ordem da API. */
const ORDEM_TIPOS = ['rei', 'rainha', 'dama', 'torre', 'bispo', 'cavalo', 'peao', 'peão'];
/** A API grava alguns tipos sem acento. */
const ACENTOS: Record<string, string> = { peao: 'Peão' };

export interface GrupoPeca {
  tipo: string;
  /** Quantidade por cor, na ordem em que a API devolveu. */
  cores: { cor: string; quantidade: number }[];
  total: number;
  alturaCm: number | null;
  diametroCm: number | null;
  material: string | null;
}

const chave = (tipo: string) => tipo.trim().toLowerCase();
export const nomeTipo = (tipo: string) => ACENTOS[chave(tipo)] ?? tipo.trim().replace(/^./, (c) => c.toUpperCase());

/** Peças do kit agrupadas por tipo e, dentro do tipo, por cor. Só reorganiza o que a API mandou. */
export function agruparKit(itens: ItemKitCliente[]): GrupoPeca[] {
  const grupos = new Map<string, GrupoPeca>();
  for (const { peca, quantidade } of itens) {
    const k = chave(peca.tipo);
    const grupo = grupos.get(k) ?? { tipo: nomeTipo(peca.tipo), cores: [], total: 0, alturaCm: null, diametroCm: null, material: null };
    const cor = grupo.cores.find((c) => c.cor === peca.cor);
    if (cor) cor.quantidade += quantidade;
    else grupo.cores.push({ cor: peca.cor, quantidade });
    grupo.total += quantidade;
    grupo.alturaCm ??= peca.alturaCm ?? null;
    grupo.diametroCm ??= peca.diametroCm ?? null;
    grupo.material ??= peca.material?.nome ?? null;
    grupos.set(k, grupo);
  }
  const posicao = (tipo: string) => { const i = ORDEM_TIPOS.indexOf(chave(tipo)); return i < 0 ? ORDEM_TIPOS.length : i; };
  return [...grupos.values()].sort((a, b) => posicao(a.tipo) - posicao(b.tipo));
}

/** Total de peças por cor (ex.: Branco 16, Preto 16). */
export function totalPorCor(grupos: GrupoPeca[]): { cor: string; quantidade: number }[] {
  const mapa = new Map<string, number>();
  for (const g of grupos) for (const c of g.cores) mapa.set(c.cor, (mapa.get(c.cor) ?? 0) + c.quantidade);
  return [...mapa].map(([cor, quantidade]) => ({ cor, quantidade }));
}

/**
 * Relacionados, calculados da lista do catálogo: mesma abertura (tipo de relógio) ou mesmo
 * material do tabuleiro. Quem combina nos dois vem primeiro; esgotados vão para o fim.
 */
export function relacionados(atual: JogoCliente, todos: JogoCliente[], limite = 4): JogoCliente[] {
  const abertura = relogioDe(atual);
  const material = atual.tabuleiro?.material?.nome?.toLowerCase();
  return todos
    .filter((j) => j.id !== atual.id)
    .map((j) => {
      const mesmaAbertura = relogioDe(j) === abertura;
      const mesmoMaterial = !!material && j.tabuleiro?.material?.nome?.toLowerCase() === material;
      const esgotado = j.estoqueDisponivel === 0;
      return { j, pontos: (mesmaAbertura ? 2 : 0) + (mesmoMaterial ? 1 : 0) - (esgotado ? 0.5 : 0), combina: mesmaAbertura || mesmoMaterial };
    })
    .filter((x) => x.combina)
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, limite)
    .map((x) => x.j);
}
