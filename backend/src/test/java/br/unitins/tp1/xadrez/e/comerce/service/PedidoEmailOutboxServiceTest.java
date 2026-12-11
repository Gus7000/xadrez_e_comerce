package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.mensageria.PedidoEmailDados;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoEmailOutbox;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoEmailOutboxRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@QuarkusTest
class PedidoEmailOutboxServiceTest {

    @Inject
    PedidoEmailOutboxService outboxService;

    @Inject
    PedidoEmailOutboxRepository outboxRepository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    UsuarioRepository usuarioRepository;

    @Test
    @Transactional
    void eventoMantemSnapshotDoDestinatarioAteOEnvio() throws Exception {
        String email = "cliente.outbox." + UUID.randomUUID() + "@example.com";
        Usuario usuario = new Usuario();
        usuario.setEmail(email);
        usuario.setNome("Cliente Outbox");
        usuarioRepository.persist(usuario);

        Pedido pedido = new Pedido();
        pedido.setUsuario(usuario);
        pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        pedido.setSubtotal(new BigDecimal("125.00"));
        pedido.setDesconto(BigDecimal.ZERO);
        pedido.setFrete(BigDecimal.ZERO);
        pedido.setTaxas(BigDecimal.ZERO);
        pedido.setValorTotal(new BigDecimal("125.00"));
        pedidoRepository.persist(pedido);
        pedidoRepository.flush();

        outboxService.registrar(EventoPedidoEmailTipo.PEDIDO_CRIADO, pedido);

        PedidoEmailOutbox evento = outboxRepository
                .find("pedidoId = ?1 and tipoEvento = ?2", pedido.getId(), EventoPedidoEmailTipo.PEDIDO_CRIADO)
                .singleResult();
        assertNotNull(evento.getId());
        assertNotNull(evento.getProximaTentativaEm());
        assertEquals(pedido.getId(), evento.getPedidoId());
        assertEquals("PEDIDO_CRIADO", evento.getTipoEvento().name());
        assertEquals(new PedidoEmailDados(
                        pedido.getId(), email, "Cliente Outbox", new BigDecimal("125.00")),
                new ObjectMapper().readValue(evento.getPayload(), PedidoEmailDados.class));

        outboxService.registrarEmailEnviado(evento.getId());
        assertTrue(outboxService.emailEnviado(evento.getId()));
        assertNull(outboxService.buscarPorId(evento.getId()).getPayload());
    }
}
