package br.unitins.tp1.xadrez.e.comerce.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * Metadados de uma imagem guardada no object storage (S3/Garage).
 * Os bytes ficam no bucket; aqui fica só a referência (chave opaca gerada
 * pelo servidor) e os dados verificados do arquivo. A data de cadastro vem
 * de {@link DefaultEntity}.
 */
@Entity
@Table(name = "imagem")
public class Imagem extends DefaultEntity {

    /** Chave do objeto no bucket. Gerada pelo servidor, nunca vinda do cliente. */
    @Column(nullable = false, unique = true, length = 200)
    private String chave;

    /** Nome do arquivo enviado (apenas informativo, não é usado como chave). */
    @Column(name = "nome_original", length = 255)
    private String nomeOriginal;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "tamanho_bytes", nullable = false)
    private long tamanhoBytes;

    @Column(nullable = false)
    private int ordem;

    @Column(nullable = false)
    private boolean principal;

    @Column(nullable = false)
    private boolean ativa = true;

    public String getChave() {
        return chave;
    }

    public void setChave(String chave) {
        this.chave = chave;
    }

    public String getNomeOriginal() {
        return nomeOriginal;
    }

    public void setNomeOriginal(String nomeOriginal) {
        this.nomeOriginal = nomeOriginal;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public long getTamanhoBytes() {
        return tamanhoBytes;
    }

    public void setTamanhoBytes(long tamanhoBytes) {
        this.tamanhoBytes = tamanhoBytes;
    }

    public int getOrdem() {
        return ordem;
    }

    public void setOrdem(int ordem) {
        this.ordem = ordem;
    }

    public boolean isPrincipal() {
        return principal;
    }

    public void setPrincipal(boolean principal) {
        this.principal = principal;
    }

    public boolean isAtiva() {
        return ativa;
    }

    public void setAtiva(boolean ativa) {
        this.ativa = ativa;
    }
}
