package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.hibernate.exception.ConstraintViolationException;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResumoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ResumoAvaliacoes;
import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.Agregado;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository.Ordem;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.PersistenceException;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class AvaliacaoServiceImpl implements AvaliacaoService {

    static final String SEM_COMPRA_ENTREGUE = "Só quem recebeu este produto pode avaliá-lo.";
    static final String JA_AVALIOU = "Você já avaliou este produto. Edite a sua avaliação.";
    static final String NAO_ENCONTRADA = "Avaliação não encontrada";
    static final int PAGE_SIZE_MAXIMO = 50;

    @Inject
    AvaliacaoRepository repository;

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    @Inject
    PedidoItemRepository pedidoItemRepository;

    @Inject
    UsuarioService usuarioService;

    // --- Vitrine ---

    @Override
    public List<Avaliacao> findByJogo(Long jogoId, int page, int pageSize, String ordenacao) {
        validarPagina(page, pageSize);
        Ordem ordem = ordem(ordenacao);
        jogoExistente(jogoId);
        return repository.buscarPorJogo(jogoId, ordem).page(page, pageSize).list();
    }

    @Override
    public long countByJogo(Long jogoId) {
        return repository.contarPorJogo(jogoId);
    }

    @Override
    public AvaliacaoResumoDTO resumo(Long jogoId) {
        jogoExistente(jogoId);
        Map<Integer, Long> encontrados = repository.distribuicao(jogoId);
        Map<Integer, Long> distribuicao = new LinkedHashMap<>();
        long total = 0;
        long soma = 0;
        for (int nota = Avaliacao.NOTA_MINIMA; nota <= Avaliacao.NOTA_MAXIMA; nota++) {
            long quantidade = encontrados.getOrDefault(nota, 0L);
            distribuicao.put(nota, quantidade);
            total += quantidade;
            soma += quantidade * nota;
        }
        BigDecimal media = total == 0 ? null
                : BigDecimal.valueOf(soma).divide(BigDecimal.valueOf(total), 1, RoundingMode.HALF_UP);
        return new AvaliacaoResumoDTO(media, total, distribuicao);
    }

    @Override
    public Map<Long, ResumoAvaliacoes> resumosPorJogos(Collection<Long> jogoIds) {
        return repository.agregadosPorJogos(jogoIds).entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, e -> resumo(e.getValue())));
    }

    private static ResumoAvaliacoes resumo(Agregado agregado) {
        return new ResumoAvaliacoes(
                BigDecimal.valueOf(agregado.media()).setScale(1, RoundingMode.HALF_UP), agregado.total());
    }

    // --- /me ---

    @Override
    @Transactional
    public boolean podeAvaliar(Long jogoId) {
        jogoExistente(jogoId);
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();
        return pedidoItemRepository.existeEntreguePorUsuarioEJogo(usuario.getId(), jogoId);
    }

    @Override
    @Transactional
    public Avaliacao findMinhaPorJogo(Long jogoId) {
        jogoExistente(jogoId);
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();
        return repository.findByUsuarioEJogo(usuario.getId(), jogoId);
    }

    @Override
    @Transactional
    public Avaliacao create(AvaliacaoRequestDTO dto) {
        JogoXadrez jogo = jogoExistente(dto.jogoId());
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        if (!pedidoItemRepository.existeEntreguePorUsuarioEJogo(usuario.getId(), jogo.getId())) {
            throw new ForbiddenException(SEM_COMPRA_ENTREGUE);
        }
        if (repository.findByUsuarioEJogo(usuario.getId(), jogo.getId()) != null) {
            throw new WebApplicationException(JA_AVALIOU, Response.Status.CONFLICT);
        }

        Avaliacao avaliacao = new Avaliacao();
        avaliacao.setJogo(jogo);
        avaliacao.setUsuario(usuario);
        avaliacao.setNota(dto.nota().intValueExact());
        avaliacao.setComentario(dto.comentario());
        try {
            repository.persist(avaliacao);
            // Duas requisições simultâneas passam pela checagem acima: a constraint única decide.
            repository.flush();
        } catch (PersistenceException e) {
            if (e instanceof ConstraintViolationException || e.getCause() instanceof ConstraintViolationException) {
                throw new WebApplicationException(JA_AVALIOU, Response.Status.CONFLICT);
            }
            throw e;
        }
        return avaliacao;
    }

    @Override
    @Transactional
    public Avaliacao update(Long id, AvaliacaoUpdateDTO dto) {
        Avaliacao avaliacao = minha(id);
        avaliacao.setNota(dto.nota().intValueExact());
        avaliacao.setComentario(dto.comentario());
        repository.flush(); // data_atualizacao (@PreUpdate) já sai na resposta
        return avaliacao;
    }

    @Override
    @Transactional
    public void delete(Long id) {
        repository.delete(minha(id));
    }

    /** Só a própria: a de outro usuário responde 404, sem revelar que existe. */
    private Avaliacao minha(Long id) {
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();
        Avaliacao avaliacao = repository.findByIdEUsuario(id, usuario.getId());
        if (avaliacao == null) {
            throw new NotFoundException(NAO_ENCONTRADA);
        }
        return avaliacao;
    }

    // --- Moderação ---

    @Override
    public List<Avaliacao> findAllAdmin(int page, int pageSize, Long jogoId, Integer nota) {
        validarPagina(page, pageSize);
        validarNotaFiltro(nota);
        return repository.buscarAdmin(jogoId, nota).page(page, pageSize).list();
    }

    @Override
    public long countAdmin(Long jogoId, Integer nota) {
        return repository.contarAdmin(jogoId, nota);
    }

    @Override
    @Transactional
    public void deleteAdmin(Long id) {
        Avaliacao avaliacao = repository.findById(id);
        if (avaliacao == null) {
            throw new NotFoundException(NAO_ENCONTRADA);
        }
        repository.delete(avaliacao);
    }

    // --- Apoio ---

    private JogoXadrez jogoExistente(Long jogoId) {
        JogoXadrez jogo = jogoId != null ? jogoXadrezRepository.findById(jogoId) : null;
        if (jogo == null) {
            throw new NotFoundException("Jogo Completo não encontrado");
        }
        return jogo;
    }

    private static Ordem ordem(String ordenacao) {
        if (ordenacao == null || ordenacao.isBlank()) {
            return Ordem.RECENTES;
        }
        try {
            return Ordem.valueOf(ordenacao.strip().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Ordenação inválida. Use RECENTES, MAIOR_NOTA ou MENOR_NOTA.");
        }
    }

    private static void validarPagina(int page, int pageSize) {
        if (page < 0) {
            throw new BadRequestException("A página deve ser 0 ou maior.");
        }
        if (pageSize < 1 || pageSize > PAGE_SIZE_MAXIMO) {
            throw new BadRequestException("O tamanho da página deve ser de 1 a " + PAGE_SIZE_MAXIMO + ".");
        }
    }

    private static void validarNotaFiltro(Integer nota) {
        if (nota != null && (nota < Avaliacao.NOTA_MINIMA || nota > Avaliacao.NOTA_MAXIMA)) {
            throw new BadRequestException("O filtro de nota deve ser de 1 a 5.");
        }
    }
}
