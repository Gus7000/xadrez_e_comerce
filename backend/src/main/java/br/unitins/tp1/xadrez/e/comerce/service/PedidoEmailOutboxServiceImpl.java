package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.mensageria.MensagemPedidoEmail;
import br.unitins.tp1.xadrez.e.comerce.mensageria.PedidoEmailDados;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoEmailOutbox;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoEmailOutboxRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;

@ApplicationScoped
public class PedidoEmailOutboxServiceImpl implements PedidoEmailOutboxService {

    private static final int LIMITE_POR_EXECUCAO = 25;
    private static final int MAX_TAMANHO_ERRO = 2000;

    @Inject
    PedidoEmailOutboxRepository repository;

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

        PedidoEmailDados dados = new PedidoEmailDados(
                pedido.getId(),
                pedido.getUsuario().getEmail(),
                pedido.getUsuario().getNome(),
                pedido.getValorTotal());

        PedidoEmailOutbox evento = new PedidoEmailOutbox();
        evento.setPedidoId(pedido.getId());
        evento.setTipoEvento(tipo);
        evento.setPayload(serializar(dados));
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
