package br.unitins.tp1.xadrez.e.comerce.DTO;

/**
 * DTO para pagamento via Boleto.
 * Não requer campos adicionais de entrada;
 * linhaDigitavel, codigoBarras e dataVencimento são gerados no servidor.
 */
public class PagamentoBoletoDTO extends PagamentoDTO {

    public PagamentoBoletoDTO() {
        super("BOLETO");
    }
}
