package br.unitins.tp1.xadrez.e.comerce.mapper;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.CupomValidacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoPreviaItemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoPreviaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.service.CalculoPedido;

/** Converte o {@link CalculoPedido} nas respostas da prévia e da validação de cupom. */
public class CheckoutMapper {

    private CheckoutMapper() {
    }

    public static CupomValidacaoResponseDTO toCupomValidacaoDTO(CalculoPedido calculo) {
        CupomDesconto cupom = calculo.cupom();
        if (cupom == null) {
            return null;
        }
        return new CupomValidacaoResponseDTO(
                cupom.getCodigo(),
                cupom.getTipo(),
                cupom.getValor(),
                calculo.desconto(),
                calculo.freteGratis(),
                cupom.getDataValidade());
    }

    public static PedidoPreviaResponseDTO toPreviaDTO(CalculoPedido calculo, boolean cadastroCompleto, List<String> pendencias) {
        List<PedidoPreviaItemResponseDTO> items = calculo.linhas().stream()
                .map(linha -> new PedidoPreviaItemResponseDTO(
                        linha.jogo().getId(),
                        linha.jogo().getNome(),
                        ImagemMapper.url(linha.jogo().imagemPrincipal()),
                        linha.quantidade(),
                        linha.precoUnitario(),
                        linha.totalItem(),
                        Math.max(0, linha.jogo().getEstoqueDisponivel())))
                .toList();

        return new PedidoPreviaResponseDTO(
                items,
                calculo.subtotal(),
                calculo.desconto(),
                calculo.frete(),
                calculo.taxas(),
                calculo.valorTotal(),
                toCupomValidacaoDTO(calculo),
                cadastroCompleto,
                List.copyOf(pendencias));
    }
}
