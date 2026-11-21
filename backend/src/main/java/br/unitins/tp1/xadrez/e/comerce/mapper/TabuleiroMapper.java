package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.DTO.FabricanteClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.FabricanteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.MaterialResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Material;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;

public class TabuleiroMapper {
    public static Tabuleiro toEntity(TabuleiroRequestDTO dto, Material material, FabricanteRepository fabricanteRepository) {
        if (dto == null)
            return null;
        Tabuleiro tabuleiro = new Tabuleiro();
        tabuleiro.setTamanho(dto.tamanho());
        tabuleiro.setCustoProducao(dto.custoProducao());
        tabuleiro.setMaterial(material);
        tabuleiro.setFabricante(fabricanteRepository.findById(dto.fabricanteId()));
        return tabuleiro;
    }

    public static TabuleiroResponseDTO toResponseDTO(Tabuleiro tabuleiro) {
        return toResponseDTO(tabuleiro, true);
    }

    /** comImagens=false: dentro de um conjunto, onde as fotos vão na galeria. */
    public static TabuleiroResponseDTO toResponseDTO(Tabuleiro tabuleiro, boolean comImagens) {
        if (tabuleiro == null)
            return null;
        
        MaterialResponseDTO materialDTO = tabuleiro.getMaterial() != null 
            ? MaterialMapper.toResponseDTO(tabuleiro.getMaterial())
            : null;
        
        FabricanteResponseDTO fabricanteDTO = tabuleiro.getFabricante() != null 
            ? FabricanteMapper.toResponseDTO(tabuleiro.getFabricante())
            : null;
        
        return new TabuleiroResponseDTO(
            tabuleiro.getId(),
            tabuleiro.getTamanho(),
            tabuleiro.getCustoProducao(),
            materialDTO,
            fabricanteDTO,
            tabuleiro.getDataCadastro(),
            comImagens ? ImagemMapper.ativas(tabuleiro.getImagens()) : null
        );
    }

    public static TabuleiroClienteResponseDTO toClienteResponseDTO(Tabuleiro tabuleiro) {
        return toClienteResponseDTO(tabuleiro, true);
    }

    public static TabuleiroClienteResponseDTO toClienteResponseDTO(Tabuleiro tabuleiro, boolean comImagens) {
        if (tabuleiro == null)
            return null;

        MaterialResponseDTO materialDTO = tabuleiro.getMaterial() != null
            ? MaterialMapper.toResponseDTO(tabuleiro.getMaterial())
            : null;

        FabricanteClienteResponseDTO fabricanteDTO = tabuleiro.getFabricante() != null
            ? FabricanteMapper.toClienteResponseDTO(tabuleiro.getFabricante())
            : null;

        return new TabuleiroClienteResponseDTO(
            tabuleiro.getId(),
            tabuleiro.getTamanho(),
            materialDTO,
            fabricanteDTO,
            comImagens ? ImagemMapper.ativas(tabuleiro.getImagens()) : null
        );
    }
}
