package br.unitins.tp1.xadrez.e.comerce.model;

import jakarta.persistence.CheckConstraint;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Avaliação de um conjunto por quem o recebeu (pedido ENTREGUE). Uma por usuário e conjunto.
 * data_cadastro/data_atualizacao (DefaultEntity) são a criação e a última edição.
 * O esquema daqui deve bater com db/migration/V1.0.3__criar_avaliacao.sql.
 */
@Entity
@Table(name = "avaliacao",
        uniqueConstraints = @UniqueConstraint(name = "uk_avaliacao_usuario_jogo", columnNames = { "usuario_id", "jogo_id" }),
        indexes = @Index(name = "idx_avaliacao_jogo", columnList = "jogo_id"),
        check = @CheckConstraint(name = "ck_avaliacao_nota", constraint = "nota between 1 and 5"))
public class Avaliacao extends DefaultEntity {

    public static final int NOTA_MINIMA = 1;
    public static final int NOTA_MAXIMA = 5;
    public static final int TAMANHO_COMENTARIO = 1000;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "jogo_id", nullable = false, foreignKey = @ForeignKey(name = "fk_avaliacao_jogo"))
    private JogoXadrez jogo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false, foreignKey = @ForeignKey(name = "fk_avaliacao_usuario"))
    private Usuario usuario;

    @Column(nullable = false)
    private int nota;

    @Column(length = TAMANHO_COMENTARIO)
    private String comentario;

    public JogoXadrez getJogo() {
        return jogo;
    }

    public void setJogo(JogoXadrez jogo) {
        this.jogo = jogo;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public int getNota() {
        return nota;
    }

    public void setNota(int nota) {
        this.nota = nota;
    }

    public String getComentario() {
        return comentario;
    }

    public void setComentario(String comentario) {
        this.comentario = comentario;
    }
}
