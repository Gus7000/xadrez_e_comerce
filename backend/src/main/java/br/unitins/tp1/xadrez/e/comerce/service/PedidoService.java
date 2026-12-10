package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.LocalDateTime;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.CupomValidacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CupomValidacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.MePedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoPreviaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;


public interface PedidoService {

    // Mais recentes primeiro
    List<Pedido> findAll(int page, int pageSize);

    long count();

    Pedido findById(Long id);

    List<Pedido> findByUsuarioId(Long usuarioId, int page, int size);

    Pedido create(PedidoRequestDTO dto);

    /** Cálculo único do checkout (cupom, itens e totais), sem gravar nada. */
    CalculoPedido calcular(Usuario usuario, List<PedidoItemRequestDTO> itens, String cupomCodigo);

    /** POST /me/pedidos/previa: mesmos valores do pedido real, mais as pendências. Não grava nada. */
    PedidoPreviaResponseDTO previa(Usuario usuario, MePedidoRequestDTO dto);

    /** POST /me/cupons/validar: mesmas regras e desconto do pedido real. Não grava nada. */
    CupomValidacaoResponseDTO validarCupom(Usuario usuario, CupomValidacaoRequestDTO dto);

    Pedido cancel(Long usuarioId, Long pedidoId);

    int expirarPedidosNaoPagos(LocalDateTime agora);

    void simularEnvio(Long pedidoId);

    void simularEntrega(Long pedidoId);

    void delete(Long id);
}
