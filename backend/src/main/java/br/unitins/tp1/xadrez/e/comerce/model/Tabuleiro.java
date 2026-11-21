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

@Entity
public class Tabuleiro extends DefaultEntity {

    // Fotos do tabuleiro (componente).
    // Tabela de ligação; a ordem de exibição vem de Imagem.ordem.
    @OneToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "tabuleiro_imagem",
            joinColumns = @JoinColumn(name = "id_tabuleiro"),
            inverseJoinColumns = @JoinColumn(name = "id_imagem", unique = true))
    @OrderBy("ordem")
    @BatchSize(size = 50)
    private List<Imagem> imagens = new ArrayList<>();
    
    private String tamanho;
    @Column(name = "custo_producao")
    private BigDecimal custoProducao;
    
    @ManyToOne
    @JoinColumn(name = "id_material")
    private Material material;
    
    @ManyToOne
    @JoinColumn(name = "id_fabricante")
    private Fabricante fabricante;

    public String getTamanho() {
        return tamanho;
    }

    public void setTamanho(String tamanho) {
        this.tamanho = tamanho;
    }

    public Material getMaterial() {
        return material;
    }

    public void setMaterial(Material material) {
        this.material = material;
    }

    public Fabricante getFabricante() {
        return fabricante;
    }

    public void setFabricante(Fabricante fabricante) {
        this.fabricante = fabricante;
    }

    public BigDecimal getCustoProducao() {
        return custoProducao;
    }

    public void setCustoProducao(BigDecimal custoProducao) {
        this.custoProducao = MoneyUtil.scale(custoProducao);
    }

    public List<Imagem> getImagens() {
        return imagens;
    }

    public void setImagens(List<Imagem> imagens) {
        this.imagens = imagens;
    }
}
