package br.unitins.tp1.xadrez.e.comerce.mapper;

import br.unitins.tp1.xadrez.e.comerce.DTO.EstadoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.EstadoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Estado;

public final class EstadoMapper {

    private EstadoMapper() {
    }

    public static Estado toEntity(EstadoRequestDTO dto) {
        Estado estado = new Estado();
        estado.setUf(dto.uf().toUpperCase());
        estado.setNome(dto.nome());
        return estado;
    }

    public static EstadoResponseDTO toResponseDTO(Estado estado) {
        return new EstadoResponseDTO(estado.getId(), estado.getUf(), estado.getNome());
    }
}