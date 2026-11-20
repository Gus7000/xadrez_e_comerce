package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.CidadeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.CidadeMapper;
import br.unitins.tp1.xadrez.e.comerce.service.CidadeService;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/cliente/cidade")
@Produces(MediaType.APPLICATION_JSON)
public class CidadeClienteResource {

    @Inject
    CidadeService service;

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        return Response.ok(CidadeMapper.toResponseDTO(service.findById(id))).build();
    }

    @GET
    @Path("/codigo-ibge/{codigoIbge}")
    public Response findByCodigoIbge(@PathParam("codigoIbge") String codigoIbge) {
        return Response.ok(CidadeMapper.toResponseDTO(service.findByCodigoIbge(codigoIbge))).build();
    }

    @GET
    @Path("/estado/{estadoId}")
    public Response findByEstadoId(@PathParam("estadoId") Long estadoId) {
        return Response.ok(toResponse(service.findByEstadoId(estadoId))).build();
    }

    private List<CidadeResponseDTO> toResponse(List<br.unitins.tp1.xadrez.e.comerce.model.Cidade> cidades) {
        return cidades.stream().map(CidadeMapper::toResponseDTO).toList();
    }
}