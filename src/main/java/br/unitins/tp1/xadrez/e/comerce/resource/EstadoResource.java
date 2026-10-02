package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.EstadoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.EstadoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.EstadoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Estado;
import br.unitins.tp1.xadrez.e.comerce.service.EstadoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/admin/estado")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class EstadoResource {

    @Inject
    EstadoService service;

    @GET
    public Response findAll() {
        return Response.ok(toResponse(service.findAll())).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        return Response.ok(EstadoMapper.toResponseDTO(service.findById(id))).build();
    }

    @POST
    @Transactional
    public Response create(@Valid EstadoRequestDTO dto) {
        Estado estado = service.create(EstadoMapper.toEntity(dto));
        return Response.status(Response.Status.CREATED).entity(EstadoMapper.toResponseDTO(estado)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, @Valid EstadoRequestDTO dto) {
        service.update(id, EstadoMapper.toEntity(dto));
        return Response.noContent().build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        service.delete(id);
        return Response.noContent().build();
    }

    private List<EstadoResponseDTO> toResponse(List<Estado> estados) {
        return estados.stream().map(EstadoMapper::toResponseDTO).toList();
    }
}