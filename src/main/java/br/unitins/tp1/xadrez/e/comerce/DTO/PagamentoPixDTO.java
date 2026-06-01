package br.unitins.tp1.xadrez.e.comerce.DTO;

/**
 * DTO para pagamento via PIX.
 * Não requer campos adicionais de entrada;
 * chavePix, qrCodeCopiaECola e dataVencimento são gerados no servidor.
 */
public class PagamentoPixDTO extends PagamentoDTO {

    public PagamentoPixDTO() {
        super("PIX");
    }
}
