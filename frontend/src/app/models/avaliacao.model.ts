// Contrato das avaliações (backend/README.md, seção "Avaliações de produtos").

export type OrdenacaoAvaliacao = 'RECENTES' | 'MAIOR_NOTA' | 'MENOR_NOTA';

/** Avaliação pública: o autor vem como "Ana S." (sem e-mail, CPF ou id do usuário). */
export interface Avaliacao {
  id: number;
  nota: number;
  comentario: string | null;
  autor: string;
  dataCadastro: string;
  dataAtualizacao: string | null;
}

export interface ResumoAvaliacoes {
  /** 1 casa decimal; null sem avaliações. */
  media: number | null;
  total: number;
  /** Chaves "1" a "5" sempre presentes. */
  distribuicao: Record<string, number>;
}

/** GET /me/avaliacoes/jogo/{id}: podeAvaliar = recebeu o conjunto (pedido ENTREGUE). */
export interface MinhaAvaliacao {
  podeAvaliar: boolean;
  avaliacao: Avaliacao | null;
}

export interface AvaliacaoRequest {
  jogoId: number;
  nota: number;
  comentario: string | null;
}

export type AvaliacaoUpdate = Omit<AvaliacaoRequest, 'jogoId'>;

/** Moderação (ADMIN). */
export interface AvaliacaoAdmin extends Avaliacao {
  jogoId: number;
  jogoNome: string;
  usuarioNome: string | null;
  usuarioEmail: string;
}

export const TAMANHO_COMENTARIO = 1000;
