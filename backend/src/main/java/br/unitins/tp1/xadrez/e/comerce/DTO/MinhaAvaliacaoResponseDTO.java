package br.unitins.tp1.xadrez.e.comerce.DTO;

/**
 * GET /me/avaliacoes/jogo/{jogoId}. podeAvaliar = o usuário tem pedido ENTREGUE com o conjunto;
 * avaliacao = a dele, ou null. O formulário de criação aparece quando podeAvaliar e avaliacao == null.
 */
public record MinhaAvaliacaoResponseDTO(
        boolean podeAvaliar,
        AvaliacaoResponseDTO avaliacao) {
}
