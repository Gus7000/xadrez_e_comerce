package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.DTO.CidadeRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CidadeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Cidade;
import br.unitins.tp1.xadrez.e.comerce.model.Estado;

public final class CidadeMapper {

    private CidadeMapper() {
    }

    public static Cidade toEntity(CidadeRequestDTO dto, Estado estado) {
        Cidade cidade = new Cidade();
        cidade.setNome(dto.nome());
        cidade.setCodigoIbge(dto.codigoIbge());
        cidade.setEstado(estado);
        return cidade;
    }

    public static CidadeResponseDTO toResponseDTO(Cidade cidade) {
        Estado estado = cidade.getEstado();
        return new CidadeResponseDTO(
                cidade.getId(),
                cidade.getNome(),
                cidade.getCodigoIbge(),
                estado.getId(),
                estado.getUf(),
                estado.getNome());
    }
}