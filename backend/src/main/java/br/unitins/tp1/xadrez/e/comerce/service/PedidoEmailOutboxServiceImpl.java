package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.mapper.PedidoEmailDadosMapper;
import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.mensageria.MensagemPedidoEmail;
import br.unitins.tp1.xadrez.e.comerce.mensageria.PedidoEmailDados;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoEmailOutbox;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoEmailOutboxRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class PedidoEmailOutboxServiceImpl implements PedidoEmailOutboxService {

    private static final int LIMITE_POR_EXECUCAO = 25;
    private static final int MAX_TAMANHO_ERRO = 2000;
    /** Tamanho da coluna pedido_email_outbox.payload (V1.0.2). */
    static final int MAX_TAMANHO_PAYLOAD = 4000;

    private static final Logger LOG = Logger.getLogger(PedidoEmailOutboxServiceImpl.class);

    @Inject
    PedidoEmailOutboxRepository repository;

    @Inject
    PagamentoRepository pagamentoRepository;

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "app.pedidos.email.retry-interval")
    Duration intervaloRetry;

    @Override
    @Transactional
    public void registrar(EventoPedidoEmailTipo tipo, Pedido pedido) {
        if (pedido.getUsuario() == null || pedido.getUsuario().getEmail() == null
                || pedido.getUsuario().getEmail().isBlank()) {
            throw new IllegalStateException("O pedido não possui e-mail de destinatário");
        }

        PedidoEmailOutbox evento = new PedidoEmailOutbox();
        evento.setPedidoId(pedido.getId());
        evento.setTipoEvento(tipo);
        evento.setPayload(serializarCabendoNaColuna(PedidoEmailDadosMapper.de(pedido, pagamentoAtual(pedido))));
        evento.setProximaTentativaEm(LocalDateTime.now());
        repository.persist(evento);
    }

    @Override
    @Transactional
    public List<MensagemPedidoEmail> listarProntos() {
        return repository.listarProntos(LocalDateTime.now(), LIMITE_POR_EXECUCAO).stream()
                .map(this::paraMensagem)
                .toList();
    }

    @Override
    @Transactional
    public void registrarPublicacao(Long eventoId) {
        PedidoEmailOutbox evento = buscarObrigatorio(eventoId);
        if (evento.getEmailEnviadoEm() != null) {
            return;
        }
        evento.setUltimaPublicacaoEm(LocalDateTime.now());
        evento.setProximaTentativaEm(LocalDateTime.now().plus(intervaloRetry));
        evento.setTentativas(evento.getTentativas() + 1);
        evento.setUltimoErro(null);
    }

    @Override
    @Transactional
    public void registrarFalha(Long eventoId, String erro) {
        reagendarFalha(buscarObrigatorio(eventoId), erro);
    }

    @Override
    @Transactional
    public boolean emailEnviado(Long eventoId) {
        return buscarObrigatorio(eventoId).getEmailEnviadoEm() != null;
    }

    @Override
    @Transactional
    public void registrarEmailEnviado(Long eventoId) {
        PedidoEmailOutbox evento = buscarObrigatorio(eventoId);
        evento.setEmailEnviadoEm(LocalDateTime.now());
        evento.setPayload(null);
        evento.setUltimoErro(null);
    }

    @Override
    @Transactional
    public void registrarFalhaNoEmail(Long eventoId, String erro) {
        reagendarFalha(buscarObrigatorio(eventoId), erro);
    }

    @Override
    public long contarPorPedidoETipo(Long pedidoId, EventoPedidoEmailTipo tipo) {
        return repository.count("pedidoId = ?1 and tipoEvento = ?2", pedidoId, tipo);
    }

    @Override
    public PedidoEmailOutbox buscarPorId(Long eventoId) {
        return buscarObrigatorio(eventoId);
    }

    private MensagemPedidoEmail paraMensagem(PedidoEmailOutbox evento) {
        if (evento.getPayload() == null) {
            throw new IllegalStateException("Evento pendente sem payload: " + evento.getId());
        }
        try {
            PedidoEmailDados dados = objectMapper.readValue(evento.getPayload(), PedidoEmailDados.class);
            return new MensagemPedidoEmail(evento.getId(), evento.getTipoEvento(), dados);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Não foi possível ler o payload do evento " + evento.getId(), e);
        }
    }

    private Pagamento pagamentoAtual(Pedido pedido) {
        return pedido.getId() == null ? null : pagamentoRepository.findByPedidoId(pedido.getId());
    }

    /**
     * A coluna payload é VARCHAR(4000). Se um pedido com muitos itens passar disso, guarda o
     * retrato sem a lista de itens (o e-mail mostra só os totais), em vez de falhar o pedido.
     */
    private String serializarCabendoNaColuna(PedidoEmailDados dados) {
        String json = serializar(dados);
        if (json.length() <= MAX_TAMANHO_PAYLOAD) {
            return json;
        }
        LOG.warnf("Payload do e-mail do pedido %d com %d caracteres; itens omitidos do e-mail",
                dados.pedidoId(), json.length());
        String semItens = serializar(dados.semItens());
        if (semItens.length() <= MAX_TAMANHO_PAYLOAD) {
            return semItens;
        }
        return serializar(new PedidoEmailDados(dados.pedidoId(), dados.emailCliente(), dados.nomeCliente(),
                dados.valorTotal()));
    }

    private String serializar(PedidoEmailDados dados) {
        try {
            return objectMapper.writeValueAsString(dados);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Não foi possível serializar o evento de e-mail do pedido", e);
        }
    }

    private void reagendarFalha(PedidoEmailOutbox evento, String erro) {
        evento.setTentativas(evento.getTentativas() + 1);
        evento.setProximaTentativaEm(LocalDateTime.now().plus(intervaloRetry));
        String detalhe = erro == null ? "Falha sem mensagem de erro" : erro;
        evento.setUltimoErro(detalhe.substring(0, Math.min(detalhe.length(), MAX_TAMANHO_ERRO)));
    }

    private PedidoEmailOutbox buscarObrigatorio(Long eventoId) {
        PedidoEmailOutbox evento = repository.findById(eventoId);
        if (evento == null) {
            throw new NotFoundException("Evento de e-mail não encontrado");
        }
        return evento;
    }
}
