package br.unitins.tp1.xadrez.e.comerce.model;

import java.math.BigDecimal;
import java.util.List;

import org.hibernate.annotations.BatchSize;

import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "kit_peca")
public class KitPeca extends DefaultEntity {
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
}
