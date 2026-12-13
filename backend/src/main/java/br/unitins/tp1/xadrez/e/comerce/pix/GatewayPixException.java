package br.unitins.tp1.xadrez.e.comerce.pix;

/**
 * Falha ao falar com o gateway. A mensagem é legível para o admin/cliente e nunca contém
 * token, assinatura ou dados pessoais. {@code recusado} = o gateway respondeu com erro de
 * negócio (4xx); falso = indisponibilidade/erro de rede (5xx, timeout).
 */
public class GatewayPixException extends RuntimeException {

    private final boolean recusado;
    private final int statusHttp;

    public GatewayPixException(String mensagem, boolean recusado, int statusHttp) {
        super(mensagem);
        this.recusado = recusado;
        this.statusHttp = statusHttp;
    }

    public boolean isRecusado() {
        return recusado;
    }

    public int getStatusHttp() {
        return statusHttp;
    }
}
