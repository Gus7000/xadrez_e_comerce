package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.EstadoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.EstadoMapper;
import br.unitins.tp1.xadrez.e.comerce.service.EstadoService;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/cliente/estado")
@Produces(MediaType.APPLICATION_JSON)
public class EstadoClienteResource {

    @Inject
    EstadoService service;

    @GET
    public Response findAll() {
        List<EstadoResponseDTO> estados = service.findAll().stream()
                .map(EstadoMapper::toResponseDTO)
                .toList();
        return Response.ok(estados).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        return Response.ok(EstadoMapper.toResponseDTO(service.findById(id))).build();
    }
}