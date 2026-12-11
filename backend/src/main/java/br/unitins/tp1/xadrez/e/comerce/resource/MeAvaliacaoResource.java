package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.MinhaAvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.AvaliacaoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Avaliacao;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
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

@Path("/me/avaliacoes")
@Tag(name = "Me - Avaliações")
@Produces(MediaType.APPLICATION_JSON)
// @Consumes só nas rotas com corpo: GET e DELETE não exigem Content-Type.
@RolesAllowed("CLIENTE")
public class MeAvaliacaoResource {

    @Inject
    AvaliacaoService service;

    /** O que o front precisa para decidir entre formulário, "Editar/Excluir" ou o aviso da regra. */
    @GET
    @Path("/jogo/{jogoId}")
    public Response minhaPorJogo(@PathParam("jogoId") Long jogoId) {
        boolean podeAvaliar = service.podeAvaliar(jogoId);
        Avaliacao minha = service.findMinhaPorJogo(jogoId);
        return Response.ok(new MinhaAvaliacaoResponseDTO(podeAvaliar, AvaliacaoMapper.toResponseDTO(minha))).build();
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response create(@NotNull(message = "Informe a avaliação.") @Valid AvaliacaoRequestDTO dto) {
        Avaliacao avaliacao = service.create(dto);
        return Response.status(Response.Status.CREATED).entity(AvaliacaoMapper.toResponseDTO(avaliacao)).build();
    }

    @PUT
    @Consumes(MediaType.APPLICATION_JSON)
    @Path("/{id}")
    public Response update(@PathParam("id") Long id, @NotNull(message = "Informe a avaliação.") @Valid AvaliacaoUpdateDTO dto) {
        return Response.ok(AvaliacaoMapper.toResponseDTO(service.update(id, dto))).build();
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Long id) {
        service.delete(id);
        return Response.noContent().build();
    }
}
