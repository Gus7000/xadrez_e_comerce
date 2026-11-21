package br.unitins.tp1.xadrez.e.comerce.model;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.BatchSize;

import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

@Entity
@Table(name = "jogo_xadrez")
public class JogoXadrez extends DefaultEntity {

    // Fotos próprias do conjunto, além das dos componentes.
    // Tabela de ligação; a ordem de exibição vem de Imagem.ordem.
    @OneToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "jogo_xadrez_imagem",
            joinColumns = @JoinColumn(name = "id_jogo_xadrez"),
            inverseJoinColumns = @JoinColumn(name = "id_imagem", unique = true))
    @OrderBy("ordem")
    @BatchSize(size = 50)
    private List<Imagem> imagensAdicionais = new ArrayList<>();
    private String nome;
    private double preco;
    @Column(name = "custo_producao")
    private BigDecimal custoProducao;
    private String descricao;
    @Column(name = "estoque_disponivel" )
    private int estoqueDisponivel;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_kit_peca")
    private KitPeca kitPeca;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_tabuleiro")
    private Tabuleiro tabuleiro;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_relogio")
    private Relogio relogio;

    public String getNome() {
        return nome;
    }
    public void setNome(String nome) {
        this.nome = nome;
    }
    public double getPreco() {
        return preco;
    }
    public void setPreco(double preco) {
        this.preco = preco;
    }
    public BigDecimal getCustoProducao() {
        return custoProducao;
    }
    public void setCustoProducao(BigDecimal custoProducao) {
        this.custoProducao = MoneyUtil.scale(custoProducao);
    }
    public String getDescricao() {
        return descricao;
    }
    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }
    public int getEstoqueDisponivel() {
        return estoqueDisponivel;
    }
    public void setEstoqueDisponivel(int estoqueDisponivel) {
        this.estoqueDisponivel = estoqueDisponivel;
    }
    public KitPeca getKitPeca() {
        return kitPeca;
    }
    public void setKitPeca(KitPeca kitPeca) {
        this.kitPeca = kitPeca;
    }
    public Tabuleiro getTabuleiro() {
        return tabuleiro;
    }
    public void setTabuleiro(Tabuleiro tabuleiro) {
        this.tabuleiro = tabuleiro;
    }
    public Relogio getRelogio() {
        return relogio;
    }
    public void setRelogio(Relogio relogio) {
        this.relogio = relogio;
    }

    /**
     * Foto que representa o conjunto (vitrine e retrato no pedido): a principal
     * ativa das adicionais; sem ela, a principal ativa do tabuleiro; senão null.
     */
    public Imagem imagemPrincipal() {
        Imagem principal = Imagem.principalAtiva(imagensAdicionais);
        if (principal == null && tabuleiro != null) {
            principal = Imagem.principalAtiva(tabuleiro.getImagens());
        }
        return principal;
    }

    public List<Imagem> getImagensAdicionais() {
        return imagensAdicionais;
    }

    public void setImagensAdicionais(List<Imagem> imagensAdicionais) {
        this.imagensAdicionais = imagensAdicionais;
    }
}
