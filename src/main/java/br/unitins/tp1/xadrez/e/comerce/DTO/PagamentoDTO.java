package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.constraints.NotBlank;

/**
 * DTO Base para o fluxo de processamento de pagamento.
 * Define apenas o tipo de pagamento, permitindo polimorfismo.
 */
public abstract class PagamentoDTO {

    @NotBlank(message = "tipo é obrigatório")
    protected String tipo;

    public PagamentoDTO(String tipo) {
        this.tipo = tipo;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }
}
