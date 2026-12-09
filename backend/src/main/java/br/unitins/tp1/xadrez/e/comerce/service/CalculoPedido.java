package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;

/**
 * Valores do checkout calculados por {@link PedidoService#calcular}: o mesmo resultado
 * alimenta o POST /me/pedidos, a prévia e a validação de cupom. Nada aqui é persistido.
 */
public record CalculoPedido(
        List<Linha> linhas,
        CupomDesconto cupom,
        BigDecimal subtotal,
        BigDecimal desconto,
        BigDecimal frete,
        BigDecimal taxas,
        BigDecimal valorTotal) {

    public record Linha(JogoXadrez jogo, int quantidade, BigDecimal precoUnitario, BigDecimal totalItem) {
    }

    public boolean freteGratis() {
        return cupom != null && cupom.getTipo() == TipoCupomDesconto.FRETEGRATIS;
    }

    /** Quantidade total por jogo (o mesmo jogo em duas linhas soma), na ordem em que aparece. */
    public Map<JogoXadrez, Integer> quantidadePorJogo() {
        Map<Long, JogoXadrez> jogos = new LinkedHashMap<>();
        Map<Long, Integer> quantidades = new LinkedHashMap<>();
        for (Linha linha : linhas) {
            jogos.putIfAbsent(linha.jogo().getId(), linha.jogo());
            quantidades.merge(linha.jogo().getId(), linha.quantidade(), Integer::sum);
        }
        Map<JogoXadrez, Integer> resultado = new LinkedHashMap<>();
        quantidades.forEach((id, quantidade) -> resultado.put(jogos.get(id), quantidade));
        return resultado;
    }
}
