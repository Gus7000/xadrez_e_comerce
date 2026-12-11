package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.Collection;
import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResumoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ResumoAvaliacoes;
import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;

public interface AvaliacaoService {

    // --- Vitrine (público) ---

    /** Página de avaliações do conjunto; 404 se o conjunto não existe, 400 se a ordenação é inválida. */
    List<Avaliacao> findByJogo(Long jogoId, int page, int pageSize, String ordenacao);

    long countByJogo(Long jogoId);

    AvaliacaoResumoDTO resumo(Long jogoId);

    /** Média e total por conjunto, numa consulta só (catálogo sem N+1). Sem avaliação: fora do mapa. */
    Map<Long, ResumoAvaliacoes> resumosPorJogos(Collection<Long> jogoIds);

    // --- Usuário logado (/me) ---

    /** O usuário logado tem pedido ENTREGUE com o conjunto. */
    boolean podeAvaliar(Long jogoId);

    /** A avaliação do usuário logado para o conjunto, ou null. */
    Avaliacao findMinhaPorJogo(Long jogoId);

    Avaliacao create(AvaliacaoRequestDTO dto);

    Avaliacao update(Long id, AvaliacaoUpdateDTO dto);

    void delete(Long id);

    // --- Moderação (admin) ---

    List<Avaliacao> findAllAdmin(int page, int pageSize, Long jogoId, Integer nota);

    long countAdmin(Long jogoId, Integer nota);

    void deleteAdmin(Long id);
}
