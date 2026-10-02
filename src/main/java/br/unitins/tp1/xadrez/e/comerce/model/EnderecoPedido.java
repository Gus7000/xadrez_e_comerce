package br.unitins.tp1.xadrez.e.comerce.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class EnderecoPedido {

    @Column(length = 150)
    private String rua;

    @Column(length = 20)
    private String numero;

    @Column(length = 100)
    private String complemento;

    @Column(length = 80)
    private String bairro;

    @Column(length = 10)
    private String cep;

    @Column(length = 80)
    private String cidade;

    @Column(length = 80)
    private String estado;

    @Column(length = 2)
    private String uf;

    @Column(length = 7)
    private String codigoIbge;

    @Column(length = 80)
    private String pais;

    @Column(length = 150)
    private String nomeDestinatario;

    protected EnderecoPedido() {
    }

    public static EnderecoPedido de(Endereco endereco, String nomeDestinatario) {
        EnderecoPedido snapshot = new EnderecoPedido();
        snapshot.rua = endereco.getRua();
        snapshot.numero = endereco.getNumero();
        snapshot.complemento = endereco.getComplemento();
        snapshot.bairro = endereco.getBairro();
        snapshot.cep = endereco.getCep();
        snapshot.cidade = endereco.getCidade().getNome();
        snapshot.estado = endereco.getCidade().getEstado().getNome();
        snapshot.uf = endereco.getCidade().getEstado().getUf();
        snapshot.codigoIbge = endereco.getCidade().getCodigoIbge();
        snapshot.nomeDestinatario = nomeDestinatario;
        return snapshot;
    }

    public String getRua() {
        return rua;
    }

    public String getNumero() {
        return numero;
    }

    public String getComplemento() {
        return complemento;
    }

    public String getBairro() {
        return bairro;
    }

    public String getCep() {
        return cep;
    }

    public String getCidade() {
        return cidade;
    }

    public String getEstado() {
        return estado;
    }

    public String getUf() {
        return uf;
    }

    public String getCodigoIbge() {
        return codigoIbge;
    }

    public String getPais() {
        return pais;
    }

    public String getNomeDestinatario() {
        return nomeDestinatario;
    }
}
