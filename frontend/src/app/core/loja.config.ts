/**
 * Dados de contato da loja, num lugar só: usados pelo rodapé e pelo detalhe do pedido
 * (pagamento recusado → "Fale com a gente").
 *
 * TODO(Gustavo): trocar pelos canais reais. Os valores abaixo são EXEMPLOS e não existem.
 */
export const CONTATO_LOJA = {
  /** E-mail de atendimento (o link vira mailto:). */
  email: 'atendimento@gambito.example',
  /** Texto curto exibido no rodapé. */
  horario: 'Seg. a sex., 9h às 18h',
} as const;

/** mailto: com assunto, para o cliente não precisar explicar de que pedido se trata. */
export function linkContato(assunto?: string): string {
  return `mailto:${CONTATO_LOJA.email}${assunto ? `?subject=${encodeURIComponent(assunto)}` : ''}`;
}
