package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import br.unitins.tp1.xadrez.e.comerce.mensageria.MensagemPedidoEmail;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoEmailOutbox;

public interface PedidoEmailOutboxService {

    void registrar(EventoPedidoEmailTipo tipo, Pedido pedido);

    List<MensagemPedidoEmail> listarProntos();

    void registrarPublicacao(Long eventoId);

    void registrarFalha(Long eventoId, String erro);

    boolean emailEnviado(Long eventoId);

    void registrarEmailEnviado(Long eventoId);

    void registrarFalhaNoEmail(Long eventoId, String erro);

    long contarPorPedidoETipo(Long pedidoId, EventoPedidoEmailTipo tipo);

    PedidoEmailOutbox buscarPorId(Long eventoId);
}
