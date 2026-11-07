package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;

public record PedidoResponseDTO(
        Long id,
        Long usuarioId,
        String usuarioEmail,
        PedidoStatus status,
        PagamentoStatus pagamentoStatus,
        Long cupomId,
        BigDecimal subtotal,
        BigDecimal desconto,
        BigDecimal frete,
        BigDecimal taxas,
        BigDecimal valorTotal,
        EnderecoPedidoResponseDTO endereco,
        List<PedidoItemResponseDTO> items,
        LocalDateTime dataCadastro) {
}
