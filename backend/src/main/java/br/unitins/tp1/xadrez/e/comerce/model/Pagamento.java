package br.unitins.tp1.xadrez.e.comerce.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "pagamento")
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
public abstract class Pagamento extends DefaultEntity {

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private PagamentoStatus status;

    @Column(length = 200)
    private String identificadorTransacao;

    private BigDecimal valor;

    private LocalDateTime dataConfirmacao;

    /** Quem processa o pagamento: SIMULADO (padrão) ou MERCADOPAGO (só Pix). Ver V1.0.4. */
    @Column(name = "gateway", length = 20)
    private String gateway;

    /** Valor efetivamente cobrado no gateway (pode ser o PIX_VALOR_DEMO em vez do total). */
    @Column(name = "valor_cobrado", precision = 38, scale = 2)
    private BigDecimal valorCobrado;

    @OneToOne
    @JoinColumn(name = "pedido_id")
    private Pedido pedido;

    public PagamentoStatus getStatus() {
        return status;
    }

    public void setStatus(PagamentoStatus status) {
        this.status = status;
    }

    public String getIdentificadorTransacao() {
        return identificadorTransacao;
    }

    public void setIdentificadorTransacao(String identificadorTransacao) {
        this.identificadorTransacao = identificadorTransacao;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = MoneyUtil.scale(valor);
    }

    public String getGateway() {
        return gateway;
    }

    public void setGateway(String gateway) {
        this.gateway = gateway;
    }

    public BigDecimal getValorCobrado() {
        return valorCobrado;
    }

    public void setValorCobrado(BigDecimal valorCobrado) {
        this.valorCobrado = MoneyUtil.scale(valorCobrado);
    }

    public LocalDateTime getDataConfirmacao() {
        return dataConfirmacao;
    }

    public void setDataConfirmacao(LocalDateTime dataConfirmacao) {
        this.dataConfirmacao = dataConfirmacao;
    }

    public Pedido getPedido() {
        return pedido;
    }

    public void setPedido(Pedido pedido) {
        this.pedido = pedido;
    }
}
