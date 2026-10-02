package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.CidadeRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CidadeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.CidadeMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Cidade;
import br.unitins.tp1.xadrez.e.comerce.model.Estado;
import br.unitins.tp1.xadrez.e.comerce.service.CidadeService;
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

@Path("/admin/cidade")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class CidadeResource {

    @Inject
    CidadeService service;

    @Inject
    EstadoService estadoService;

    @GET
    public Response findAll() {
        return Response.ok(toResponse(service.findAll())).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        return Response.ok(CidadeMapper.toResponseDTO(service.findById(id))).build();
    }

    @GET
    @Path("/estado/{estadoId}")
    public Response findByEstadoId(@PathParam("estadoId") Long estadoId) {
        return Response.ok(toResponse(service.findByEstadoId(estadoId))).build();
    }

    @POST
    @Transactional
    public Response create(@Valid CidadeRequestDTO dto) {
        Cidade cidade = service.create(CidadeMapper.toEntity(dto, estadoService.findById(dto.estadoId())));
        return Response.status(Response.Status.CREATED).entity(CidadeMapper.toResponseDTO(cidade)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, @Valid CidadeRequestDTO dto) {
        Estado estado = estadoService.findById(dto.estadoId());
        service.update(id, CidadeMapper.toEntity(dto, estado));
        return Response.noContent().build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        service.delete(id);
        return Response.noContent().build();
    }

    private List<CidadeResponseDTO> toResponse(List<Cidade> cidades) {
        return cidades.stream().map(CidadeMapper::toResponseDTO).toList();
    }
}