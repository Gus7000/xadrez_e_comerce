import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';

/** Item do carrinho: só o que identifica a compra. Preço, totais e frete vêm sempre da API. */
export interface ItemCarrinho {
  jogoId: number;
  quantidade: number;
}

/** Chave do localStorage com o carrinho do navegador. */
export const CHAVE_CARRINHO = 'gambito.carrinho';
/** Limite por item, para o campo de quantidade (a API valida o resto, inclusive estoque). */
export const QUANTIDADE_MAXIMA = 99;

/**
 * Carrinho guardado no navegador (localStorage). Não existe carrinho no backend: o pedido
 * é criado só no checkout, com POST /me/pedidos { items: [{ jogoId, quantidade }] }.
 * Outras abas ficam em sincronia pelo evento "storage".
 */
@Injectable({ providedIn: 'root' })
export class CarrinhoService {
  private readonly janela = inject(DOCUMENT).defaultView;
  private readonly estado = signal<ItemCarrinho[]>(this.ler());

  readonly itens = this.estado.asReadonly();
  /** Quantidade de unidades (para o contador do header). */
  readonly totalUnidades = computed(() => this.estado().reduce((soma, item) => soma + item.quantidade, 0));

  constructor() {
    this.janela?.addEventListener('storage', (e) => {
      if (e.key === CHAVE_CARRINHO) this.estado.set(this.ler());
    });
  }

  /**
   * Soma ao carrinho, respeitando o estoque informado pela API (quando conhecido).
   * Devolve a quantidade que ficou no carrinho (0 = não foi possível adicionar).
   */
  adicionar(jogoId: number, quantidade = 1, estoque?: number | null): number {
    const atual = this.quantidadeDe(jogoId);
    const teto = tetoDe(estoque);
    if (teto === 0) return atual;
    const nova = Math.min(limitar(atual + quantidade), teto);
    if (nova === atual) return atual;
    this.atualizar((itens) =>
      atual ? itens.map((i) => (i.jogoId === jogoId ? { ...i, quantidade: nova } : i)) : [...itens, { jogoId, quantidade: nova }]);
    return nova;
  }

  /** Quantidade nova (limitada ao estoque, se informado). Menor que 1 remove. */
  alterarQuantidade(jogoId: number, quantidade: number, estoque?: number | null): void {
    if (quantidade < 1) {
      this.remover(jogoId);
      return;
    }
    const teto = Math.max(1, tetoDe(estoque));
    this.atualizar((itens) => itens.map((i) => (i.jogoId === jogoId ? { ...i, quantidade: Math.min(limitar(quantidade), teto) } : i)));
  }

  remover(jogoId: number): void {
    this.atualizar((itens) => itens.filter((i) => i.jogoId !== jogoId));
  }

  substituir(itens: readonly ItemCarrinho[]): void {
    const quantidades = new Map<number, number>();
    for (const item of itens) {
      if (!Number.isInteger(item.jogoId) || item.jogoId < 1
          || !Number.isInteger(item.quantidade) || item.quantidade < 1) {
        throw new RangeError('Itens inválidos para substituir o carrinho.');
      }
      quantidades.set(item.jogoId, Math.min(
        QUANTIDADE_MAXIMA,
        (quantidades.get(item.jogoId) ?? 0) + item.quantidade,
      ));
    }
    this.atualizar(() => [...quantidades].map(([jogoId, quantidade]) => ({ jogoId, quantidade })));
  }

  limpar(): void {
    this.atualizar(() => []);
  }

  quantidadeDe(jogoId: number): number {
    return this.estado().find((i) => i.jogoId === jogoId)?.quantidade ?? 0;
  }

  private atualizar(fn: (itens: ItemCarrinho[]) => ItemCarrinho[]): void {
    const novos = fn(this.estado());
    this.estado.set(novos);
    try {
      this.janela?.localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(novos));
    } catch {
      /* storage cheio ou bloqueado: o carrinho vale só nesta aba */
    }
  }

  /** Lê e valida o que está gravado; qualquer coisa estranha é descartada. */
  private ler(): ItemCarrinho[] {
    try {
      const bruto = JSON.parse(this.janela?.localStorage.getItem(CHAVE_CARRINHO) ?? '[]');
      if (!Array.isArray(bruto)) return [];
      return bruto
        .filter((i): i is ItemCarrinho => Number.isInteger(i?.jogoId) && i.jogoId > 0 && Number.isInteger(i?.quantidade) && i.quantidade > 0)
        .map((i) => ({ jogoId: i.jogoId, quantidade: limitar(i.quantidade) }));
    } catch {
      return [];
    }
  }
}

/** Teto por item: o estoque da API, quando conhecido, e nunca mais que QUANTIDADE_MAXIMA. */
export function tetoDe(estoque?: number | null): number {
  if (estoque === null || estoque === undefined) return QUANTIDADE_MAXIMA;
  return Math.max(0, Math.min(QUANTIDADE_MAXIMA, Math.trunc(estoque)));
}

function limitar(quantidade: number): number {
  return Math.max(1, Math.min(QUANTIDADE_MAXIMA, Math.trunc(quantidade)));
}
