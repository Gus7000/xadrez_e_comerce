package br.unitins.tp1.xadrez.e.comerce.mapper;

import java.math.BigDecimal;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ResumoAvaliacoes;
import br.unitins.tp1.xadrez.e.comerce.DTO.KitPecaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.KitPeca;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;

public class JogoXadrezMapper {
    public static JogoXadrez toEntity(JogoXadrezRequestDTO dto, KitPeca kitPeca, Tabuleiro tabuleiro, Relogio relogio) {
        if (dto == null)
            return null;
        JogoXadrez jogoXadrez = new JogoXadrez();
        jogoXadrez.setNome(dto.nome());
        jogoXadrez.setPreco(dto.preco());
        jogoXadrez.setDescricao(dto.descricao());
        jogoXadrez.setEstoqueDisponivel(dto.estoqueDisponivel());
        jogoXadrez.setKitPeca(kitPeca);
        jogoXadrez.setTabuleiro(tabuleiro);
        jogoXadrez.setRelogio(relogio);
        
        // Calcular custoProducao como soma dos 3 componentes
        if (kitPeca != null && tabuleiro != null) {
            BigDecimal soma = kitPeca.getCustoProducao()
                .add(tabuleiro.getCustoProducao());
            if (relogio != null) {
                soma = soma.add(relogio.getCustoProducao());
            }
            jogoXadrez.setCustoProducao(soma);
        }
        
        return jogoXadrez;
    }

    public static JogoXadrezResponseDTO toResponseDTO(JogoXadrez jogoXadrez) {
        if (jogoXadrez == null)
            return null;
        if (jogoXadrez.getKitPeca() == null || jogoXadrez.getTabuleiro() == null)
            return null;

        KitPecaResponseDTO kitPecaDTO = KitPecaMapper.toResponseDTO(jogoXadrez.getKitPeca(), false);
        TabuleiroResponseDTO tabuleiroDTO = TabuleiroMapper.toResponseDTO(jogoXadrez.getTabuleiro(), false);
        RelogioResponseDTO relogioDTO = jogoXadrez.getRelogio() != null ? RelogioMapper.toResponseDTO(jogoXadrez.getRelogio(), false) : null;

        return new JogoXadrezResponseDTO(
            jogoXadrez.getId(),
            jogoXadrez.getNome(),
            jogoXadrez.getPreco(),
            jogoXadrez.getCustoProducao(),
            jogoXadrez.getDescricao(),
            jogoXadrez.getEstoqueDisponivel(),
            kitPecaDTO,
            tabuleiroDTO,
            relogioDTO,
            jogoXadrez.getDataCadastro(),
            ImagemMapper.url(jogoXadrez.imagemPrincipal()),
            ImagemMapper.galeria(jogoXadrez)
        );
    }

    /** Sem resumo de avaliações (conjunto sem avaliação: média null, total 0). */
    public static JogoXadrezClienteResponseDTO toClienteResponseDTO(JogoXadrez jogoXadrez) {
        return toClienteResponseDTO(jogoXadrez, null);
    }

    /** resumo = média e total já calculados numa consulta agregada (ver AvaliacaoService.resumosPorJogos). */
    public static JogoXadrezClienteResponseDTO toClienteResponseDTO(JogoXadrez jogoXadrez, ResumoAvaliacoes resumo) {
        if (jogoXadrez == null)
            return null;
        if (jogoXadrez.getKitPeca() == null || jogoXadrez.getTabuleiro() == null)
            return null;

        KitPecaClienteResponseDTO kitPecaDTO = KitPecaMapper.toClienteResponseDTO(jogoXadrez.getKitPeca(), false);
        TabuleiroClienteResponseDTO tabuleiroDTO = TabuleiroMapper.toClienteResponseDTO(jogoXadrez.getTabuleiro(), false);
        RelogioClienteResponseDTO relogioDTO = jogoXadrez.getRelogio() != null ? RelogioMapper.toClienteResponseDTO(jogoXadrez.getRelogio(), false) : null;

        return new JogoXadrezClienteResponseDTO(
            jogoXadrez.getId(),
            jogoXadrez.getNome(),
            jogoXadrez.getPreco(),
            jogoXadrez.getDescricao(),
            kitPecaDTO,
            tabuleiroDTO,
            relogioDTO,
            ImagemMapper.url(jogoXadrez.imagemPrincipal()),
            ImagemMapper.galeria(jogoXadrez),
            Math.max(0, jogoXadrez.getEstoqueDisponivel()),
            resumo != null ? resumo.media() : null,
            resumo != null ? resumo.total() : 0
        );
    }
}
