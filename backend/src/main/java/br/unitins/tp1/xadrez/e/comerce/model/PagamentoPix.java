package br.unitins.tp1.xadrez.e.comerce.model;

import java.time.OffsetDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("PIX")
public class PagamentoPix extends Pagamento {

    /** Chave fictícia do gateway simulado (mantida para os pagamentos simulados). */
    @Column(length = 255)
    private String chavePix;

    /** Código "Pix copia e cola" devolvido pelo gateway real. */
    @Column(name = "pix_copia_cola", length = 1000)
    private String pixCopiaCola;

    /** Imagem do QR Code em base64 (sem o prefixo data:). */
    @Column(name = "pix_qr_base64", length = 20000)
    private String pixQrBase64;

    /** Momento em que a cobrança Pix deixa de aceitar pagamento. */
    @Column(name = "pix_expira_em")
    private OffsetDateTime pixExpiraEm;

    public String getChavePix() {
        return chavePix;
    }

    public void setChavePix(String chavePix) {
        this.chavePix = chavePix;
    }

    public String getPixCopiaCola() {
        return pixCopiaCola;
    }

    public void setPixCopiaCola(String pixCopiaCola) {
        this.pixCopiaCola = pixCopiaCola;
    }

    public String getPixQrBase64() {
        return pixQrBase64;
    }

    public void setPixQrBase64(String pixQrBase64) {
        this.pixQrBase64 = pixQrBase64;
    }

    public OffsetDateTime getPixExpiraEm() {
        return pixExpiraEm;
    }

    public void setPixExpiraEm(OffsetDateTime pixExpiraEm) {
        this.pixExpiraEm = pixExpiraEm;
    }

    /** Pix ainda pendente cujo prazo já passou. */
    public boolean isPixExpirado(OffsetDateTime agora) {
        return getStatus() == PagamentoStatus.PENDENTE && pixExpiraEm != null && !agora.isBefore(pixExpiraEm);
    }
}
