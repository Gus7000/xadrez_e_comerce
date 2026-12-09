package br.unitins.tp1.xadrez.e.comerce.DTO;

import java.math.BigDecimal;
import java.time.LocalDate;

import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;

public record CupomValidacaoResponseDTO(
        String codigo,
        /** FIXO | PERCENTUAL | FRETEGRATIS */
        TipoCupomDesconto tipo,
        /** Valor configurado no cupom (R$ ou %). */
        BigDecimal valor,
        /** Desconto calculado para estes items, em R$ (0,00 no FRETEGRATIS). */
        BigDecimal desconto,
        Boolean freteGratis,
        /** Pode ser null. */
        LocalDate dataValidade) {
}
