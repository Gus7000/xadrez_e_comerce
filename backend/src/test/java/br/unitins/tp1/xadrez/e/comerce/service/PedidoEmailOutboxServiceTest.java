package br.unitins.tp1.xadrez.e.comerce.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.mensageria.PedidoEmailDados;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoEmailOutbox;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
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
        // Campos da primeira versão + os opcionais (pedido sem itens, pagamento nem endereço).
        assertEquals(new PedidoEmailDados(
                        pedido.getId(), email, "Cliente Outbox", new BigDecimal("125.00"),
                        null, new BigDecimal("125.00"), new BigDecimal("0.00"), new BigDecimal("0.00"),
                        new BigDecimal("0.00"), null, null, null),
                new ObjectMapper().readValue(evento.getPayload(), PedidoEmailDados.class));

        outboxService.registrarEmailEnviado(evento.getId());
        assertTrue(outboxService.emailEnviado(evento.getId()));
        assertNull(outboxService.buscarPorId(evento.getId()).getPayload());
    }

    @Test
    @Transactional
    void eventoGuardaItensETotaisDoPedido() throws Exception {
        Pedido pedido = pedidoComItens(2, "Conjunto Clube");

        outboxService.registrar(EventoPedidoEmailTipo.PEDIDO_CRIADO, pedido);

        PedidoEmailDados dados = new ObjectMapper().readValue(payloadDe(pedido), PedidoEmailDados.class);
        assertEquals(2, dados.itens().size());
        assertEquals("Conjunto Clube 0", dados.itens().get(0).nome());
        assertEquals(1, dados.itens().get(0).quantidade());
        assertEquals(new BigDecimal("50.00"), dados.itens().get(0).precoUnitario());
        assertEquals(new BigDecimal("100.00"), dados.subtotal());
        assertEquals(new BigDecimal("10.00"), dados.frete());
        assertNull(dados.metodoPagamento());
        assertNull(dados.codigoPix());
    }

    @Test
    @Transactional
    void payloadMaiorQueAColunaOmiteOsItensMasMantemOsTotais() throws Exception {
        // 80 itens com nomes longos passariam dos 4000 caracteres da coluna payload.
        Pedido pedido = pedidoComItens(80, "Conjunto de torneio oficial com tabuleiro de madeira maciça");

        outboxService.registrar(EventoPedidoEmailTipo.PEDIDO_CRIADO, pedido);

        String payload = payloadDe(pedido);
        assertTrue(payload.length() <= 4000, "payload com " + payload.length() + " caracteres");
        PedidoEmailDados dados = new ObjectMapper().readValue(payload, PedidoEmailDados.class);
        assertNull(dados.itens());
        assertEquals(pedido.getValorTotal(), dados.valorTotal());
        assertEquals(pedido.getSubtotal(), dados.subtotal());
    }

    private Pedido pedidoComItens(int quantidadeItens, String nomeBase) {
        Usuario usuario = new Usuario();
        usuario.setEmail("cliente.itens." + UUID.randomUUID() + "@example.com");
        usuario.setNome("Cliente Itens");
        usuarioRepository.persist(usuario);

        BigDecimal subtotal = new BigDecimal("50.00").multiply(BigDecimal.valueOf(quantidadeItens));
        Pedido pedido = new Pedido();
        pedido.setUsuario(usuario);
        pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);
        pedido.setSubtotal(subtotal);
        pedido.setDesconto(BigDecimal.ZERO);
        pedido.setFrete(new BigDecimal("10.00"));
        pedido.setTaxas(BigDecimal.ZERO);
        pedido.setValorTotal(subtotal.add(new BigDecimal("10.00")));
        pedidoRepository.persist(pedido);
        pedidoRepository.flush();

        // Itens só em memória: o mapper do e-mail lê pedido.getItems() (como no checkout).
        List<PedidoItem> itens = new ArrayList<>();
        for (int i = 0; i < quantidadeItens; i++) {
            PedidoItem item = new PedidoItem();
            item.setPedido(pedido);
            item.setJogoNome(nomeBase + " " + i);
            item.setQuantidade(1);
            item.setPrecoUnitario(new BigDecimal("50.00"));
            itens.add(item);
        }
        pedido.setItems(itens);
        return pedido;
    }

    private String payloadDe(Pedido pedido) {
        return outboxRepository
                .find("pedidoId = ?1 and tipoEvento = ?2", pedido.getId(), EventoPedidoEmailTipo.PEDIDO_CRIADO)
                .singleResult()
                .getPayload();
    }
}
