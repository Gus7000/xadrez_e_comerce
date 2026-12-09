import { ParamMap, Params } from '@angular/router';
import { JogoCliente } from '../../models/cliente.model';

/**
 * Filtros do catálogo. A API (GET /cliente/jogo-xadrez) não filtra nem pagina: devolve tudo.
 * Então o filtro roda aqui, sobre a lista devolvida, e o estado mora na URL:
 *
 *   ?q=texto
 *   &relogio=sem&relogio=analogico       (sem | analogico | digital; "com" = qualquer relógio)
 *   &material=Madeira&tamanho=45 cm      (material e tamanho do tabuleiro)
 *   &pecas=madeira                       (material das peças do kit)
 *   &fabricante=Gabriel                  (de qualquer componente: tabuleiro, peças ou relógio)
 *   &min=100&max=500                     (faixa de preço, em R$)
 *   &ordem=menor                         (nome | menor | maior)
 *
 * Valores de texto vêm da própria API e são comparados sem diferenciar maiúsculas.
 */
export type Relogio = 'sem' | 'analogico' | 'digital' | 'com';
export type Ordenacao = 'nome' | 'menor' | 'maior';
export type Faceta = 'relogio' | 'material' | 'tamanho' | 'pecas' | 'fabricante';

export interface Filtros {
  q: string;
  relogio: Relogio[];
  material: string[];
  tamanho: string[];
  pecas: string[];
  fabricante: string[];
  min: number | null;
  max: number | null;
  ordem: Ordenacao;
}

export const FILTROS_VAZIOS: Filtros = {
  q: '', relogio: [], material: [], tamanho: [], pecas: [], fabricante: [], min: null, max: null, ordem: 'nome',
};

export const FACETAS: Faceta[] = ['relogio', 'material', 'tamanho', 'pecas', 'fabricante'];
const RELOGIOS: Relogio[] = ['sem', 'analogico', 'digital', 'com'];
const ORDENS: Ordenacao[] = ['nome', 'menor', 'maior'];

export const ROTULO_RELOGIO: Record<Relogio, string> = {
  sem: 'Sem relógio', analogico: 'Relógio analógico', digital: 'Relógio digital', com: 'Com relógio',
};

export const TITULO_FACETA: Record<Faceta, string> = {
  relogio: 'Relógio', material: 'Material do tabuleiro', tamanho: 'Tamanho do tabuleiro', pecas: 'Material das peças', fabricante: 'Fabricante',
};

/** Só para exibir: a API às vezes manda "madeira", às vezes "Madeira". */
export const capitalizar = (v: string) => v.charAt(0).toLocaleUpperCase('pt-BR') + v.slice(1);

const chave = (v: string) => v.trim().toLocaleLowerCase('pt-BR');

function unicos(valores: string[]): string[] {
  const vistos = new Map<string, string>();
  for (const v of valores) {
    const limpo = v?.trim();
    if (limpo && !vistos.has(chave(limpo))) vistos.set(chave(limpo), limpo);
  }
  return [...vistos.values()];
}

function numero(valor: string | null): number | null {
  if (valor === null || valor.trim() === '') return null;
  const n = Number(valor.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** URL → estado. Valores inválidos são ignorados (a URL é editável pelo usuário). */
export function lerFiltros(params: ParamMap): Filtros {
  let min = numero(params.get('min'));
  let max = numero(params.get('max'));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  const ordem = params.get('ordem') as Ordenacao;
  return {
    q: (params.get('q') ?? '').trim(),
    relogio: unicos(params.getAll('relogio')).filter((r): r is Relogio => RELOGIOS.includes(r as Relogio)),
    material: unicos(params.getAll('material')),
    tamanho: unicos(params.getAll('tamanho')),
    pecas: unicos(params.getAll('pecas')),
    fabricante: unicos(params.getAll('fabricante')),
    min,
    max,
    ordem: ORDENS.includes(ordem) ? ordem : 'nome',
  };
}

/** Estado → query params. Tudo que é padrão sai da URL (null remove o parâmetro). */
export function paraParams(f: Filtros): Params {
  const lista = (v: string[]) => (v.length ? v : null);
  return {
    q: f.q.trim() || null,
    relogio: lista(f.relogio),
    material: lista(f.material),
    tamanho: lista(f.tamanho),
    pecas: lista(f.pecas),
    fabricante: lista(f.fabricante),
    min: f.min ?? null,
    max: f.max ?? null,
    ordem: f.ordem === 'nome' ? null : f.ordem,
  };
}

export function contarAtivos(f: Filtros): number {
  return (f.q ? 1 : 0) + FACETAS.reduce((n, k) => n + f[k].length, 0) + (f.min !== null ? 1 : 0) + (f.max !== null ? 1 : 0);
}

// ---------- valores de cada conjunto (direto do DTO da API) ----------

export function relogioDe(jogo: JogoCliente): Relogio {
  if (!jogo.relogio) return 'sem';
  if (jogo.relogio.relogioDigital) return 'digital';
  if (jogo.relogio.relogioAnalogico) return 'analogico';
  return 'com';
}

export function valoresDe(jogo: JogoCliente, faceta: Faceta): string[] {
  switch (faceta) {
    case 'relogio': return [relogioDe(jogo)];
    case 'material': return unicos([jogo.tabuleiro?.material?.nome ?? '']);
    case 'tamanho': return unicos([jogo.tabuleiro?.tamanho ?? '']);
    case 'pecas': return unicos((jogo.kitPeca?.itens ?? []).map((i) => i.peca?.material?.nome ?? ''));
    case 'fabricante': return unicos([jogo.tabuleiro?.fabricante?.nome ?? '', jogo.kitPeca?.fabricante?.nome ?? '', jogo.relogio?.fabricante?.nome ?? '']);
  }
}

function casaFaceta(jogo: JogoCliente, faceta: Faceta, escolhidos: string[]): boolean {
  if (!escolhidos.length) return true;
  if (faceta === 'relogio') {
    const r = relogioDe(jogo);
    return escolhidos.some((e) => e === r || (e === 'com' && r !== 'sem'));
  }
  const meus = valoresDe(jogo, faceta).map(chave);
  return escolhidos.some((e) => meus.includes(chave(e)));
}

/** Dentro de uma faceta: OU. Entre facetas: E. `ignorar` serve para contar as opções de uma faceta. */
export function casa(jogo: JogoCliente, f: Filtros, ignorar?: Faceta): boolean {
  if (f.q) {
    const termo = chave(f.q);
    if (!chave(`${jogo.nome} ${jogo.descricao ?? ''}`).includes(termo)) return false;
  }
  if (f.min !== null && jogo.preco < f.min) return false;
  if (f.max !== null && jogo.preco > f.max) return false;
  return FACETAS.every((k) => k === ignorar || casaFaceta(jogo, k, f[k]));
}

export function filtrar(jogos: JogoCliente[], f: Filtros): JogoCliente[] {
  const lista = jogos.filter((j) => casa(j, f));
  return lista.sort((a, b) => {
    if (f.ordem === 'menor') return a.preco - b.preco || a.nome.localeCompare(b.nome, 'pt-BR');
    if (f.ordem === 'maior') return b.preco - a.preco || a.nome.localeCompare(b.nome, 'pt-BR');
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}

export interface Opcao {
  valor: string;
  rotulo: string;
  /** Quantos conjuntos ficam se esta opção for marcada (considerando os outros filtros). */
  contagem: number;
}

/** Opções de cada faceta, só com valores que existem nos dados da API. */
export function opcoes(jogos: JogoCliente[], f: Filtros): Record<Faceta, Opcao[]> {
  const resultado = {} as Record<Faceta, Opcao[]>;
  for (const faceta of FACETAS) {
    const base = jogos.filter((j) => casa(j, f, faceta));
    const valores = faceta === 'relogio'
      ? (['sem', 'analogico', 'digital', 'com'] as Relogio[]).filter((r) => r !== 'com' || jogos.some((j) => relogioDe(j) === 'com'))
      : unicos(jogos.flatMap((j) => valoresDe(j, faceta))).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
    // Marcados continuam visíveis mesmo sem conjuntos (para poder desmarcar).
    const todos = unicos([...valores, ...f[faceta]]);
    resultado[faceta] = todos.map((valor) => ({
      valor,
      rotulo: faceta === 'relogio' ? ROTULO_RELOGIO[valor as Relogio] : capitalizar(valor),
      contagem: base.filter((j) => casaFaceta(j, faceta, [valor])).length,
    }));
  }
  return resultado;
}

/** Menor e maior preço da coleção (para os placeholders da faixa de preço). */
export function faixaDePreco(jogos: JogoCliente[]): { min: number; max: number } | null {
  if (!jogos.length) return null;
  const precos = jogos.map((j) => j.preco);
  return { min: Math.floor(Math.min(...precos)), max: Math.ceil(Math.max(...precos)) };
}
