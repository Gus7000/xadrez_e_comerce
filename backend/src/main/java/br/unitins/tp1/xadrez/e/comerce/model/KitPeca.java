package br.unitins.tp1.xadrez.e.comerce.model;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.BatchSize;

import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.persistence.CascadeType;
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
@Table(name = "kit_peca")
public class KitPeca extends DefaultEntity {

    // Fotos do kit de peças (componente).
    // Tabela de ligação; a ordem de exibição vem de Imagem.ordem.
    @OneToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "kit_peca_imagem",
            joinColumns = @JoinColumn(name = "id_kit_peca"),
            inverseJoinColumns = @JoinColumn(name = "id_imagem", unique = true))
    @OrderBy("ordem")
    @BatchSize(size = 50)
    private List<Imagem> imagens = new ArrayList<>();
   // BatchSize: na listagem paginada, carrega os itens de vários kits numa só consulta (evita N+1)
   @OneToMany(mappedBy = "kit", cascade = CascadeType.ALL, orphanRemoval = true)
   @BatchSize(size = 50)
    private List<ItemKit> itens;
   @Column(name = "custo_producao")
   private BigDecimal custoProducao;
   @ManyToOne
   @JoinColumn(name = "id_fabricante")
    private Fabricante fabricante;

   public List<ItemKit> getItens() {
    return itens;
   }

   public void setItens(List<ItemKit> itens) {
    this.itens = itens;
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
