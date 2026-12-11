package br.unitins.tp1.xadrez.e.comerce.model;

import java.time.LocalDateTime;

import br.unitins.tp1.xadrez.e.comerce.mensageria.EventoPedidoEmailTipo;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "pedido_email_outbox", indexes = {
        @Index(name = "idx_pedido_email_outbox_pedido", columnList = "pedido_id"),
        @Index(name = "idx_pedido_email_outbox_retry", columnList = "email_enviado_em,proxima_tentativa_em,id")
})
public class PedidoEmailOutbox {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pedido_id", nullable = false)
    private Long pedidoId;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_evento", nullable = false, length = 40)
    private EventoPedidoEmailTipo tipoEvento;

    @Column(length = 4000)
    private String payload;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "ultima_publicacao_em")
    private LocalDateTime ultimaPublicacaoEm;

    @Column(name = "proxima_tentativa_em", nullable = false)
    private LocalDateTime proximaTentativaEm;

    @Column(name = "email_enviado_em")
    private LocalDateTime emailEnviadoEm;

    @Column(nullable = false)
    private int tentativas;

    @Column(name = "ultimo_erro", length = 2000)
    private String ultimoErro;

    @PrePersist
    void preencherCriacao() {
        if (criadoEm == null) {
            criadoEm = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Long getPedidoId() {
        return pedidoId;
    }

    public void setPedidoId(Long pedidoId) {
        this.pedidoId = pedidoId;
    }

    public EventoPedidoEmailTipo getTipoEvento() {
        return tipoEvento;
    }

    public void setTipoEvento(EventoPedidoEmailTipo tipoEvento) {
        this.tipoEvento = tipoEvento;
    }

    public String getPayload() {
        return payload;
    }

    public void setPayload(String payload) {
        this.payload = payload;
    }

    public LocalDateTime getCriadoEm() {
        return criadoEm;
    }

    public LocalDateTime getUltimaPublicacaoEm() {
        return ultimaPublicacaoEm;
    }

    public void setUltimaPublicacaoEm(LocalDateTime ultimaPublicacaoEm) {
        this.ultimaPublicacaoEm = ultimaPublicacaoEm;
    }

    public LocalDateTime getProximaTentativaEm() {
        return proximaTentativaEm;
    }

    public void setProximaTentativaEm(LocalDateTime proximaTentativaEm) {
        this.proximaTentativaEm = proximaTentativaEm;
    }

    public LocalDateTime getEmailEnviadoEm() {
        return emailEnviadoEm;
    }

    public void setEmailEnviadoEm(LocalDateTime emailEnviadoEm) {
        this.emailEnviadoEm = emailEnviadoEm;
    }

    public int getTentativas() {
        return tentativas;
    }

    public void setTentativas(int tentativas) {
        this.tentativas = tentativas;
    }

    public String getUltimoErro() {
        return ultimoErro;
    }

    public void setUltimoErro(String ultimoErro) {
        this.ultimoErro = ultimoErro;
    }
}
