package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;

import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;

public record PagamentoResponseDTO(
        Long id,
        Long pedidoId,
        String tipo,
        PagamentoStatus status,
        String identificadorTransacao,
        BigDecimal valor,
        LocalDateTime dataConfirmacao,
        String chavePix,
        String bandeira,
        Integer parcelas,
        String nomeTitular,
        String ultimosDigitos,
        String banco,
        String linhaDigitavel,
        LocalDate dataVencimento,
        LocalDateTime dataCadastro,
        /** SIMULADO ou MERCADOPAGO. */
        String gateway,
        /** Valor efetivamente cobrado (menor que o total quando há PIX_VALOR_DEMO). */
        BigDecimal valorCobrado,
        String pixCopiaCola,
        /** PNG/JPEG do QR Code em base64, sem o prefixo data:. */
        String pixQrBase64,
        OffsetDateTime pixExpiraEm,
        /** Pix pendente com prazo vencido: o cliente pode gerar um novo. */
        boolean pixExpirado) {
}
