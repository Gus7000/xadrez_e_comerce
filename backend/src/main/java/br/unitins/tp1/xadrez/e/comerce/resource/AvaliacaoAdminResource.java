package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.PageResponse;
import br.unitins.tp1.xadrez.e.comerce.mapper.AvaliacaoMapper;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/** Moderação: avaliações são publicadas na hora; o admin lista e remove. */
@Path("/admin/avaliacoes")
@Tag(name = "Admin - Avaliações")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class AvaliacaoAdminResource {

    @Inject
    AvaliacaoService service;

    @GET
    public Response findAll(@QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("pageSize") @DefaultValue("10") int pageSize,
            @QueryParam("jogoId") Long jogoId,
            @QueryParam("nota") Integer nota) {
        var avaliacoes = service.findAllAdmin(page, pageSize, jogoId, nota);
        return Response.ok(PageResponse.of(avaliacoes, page, pageSize, service.countAdmin(jogoId, nota),
                AvaliacaoMapper::toAdminResponseDTO)).build();
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Long id) {
        service.deleteAdmin(id);
        return Response.noContent().build();
    }
}
