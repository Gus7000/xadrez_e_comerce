package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.PageResponse;
import br.unitins.tp1.xadrez.e.comerce.mapper.AvaliacaoMapper;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import jakarta.inject.Inject;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/** Avaliações na vitrine (leitura pública). Sem dados pessoais do autor. */
@Path("/cliente/jogo-xadrez/{id}/avaliacoes")
@Tag(name = "Cliente - Avaliações")
@Produces(MediaType.APPLICATION_JSON)
public class AvaliacaoClienteResource {

    @Inject
    AvaliacaoService service;

    /** ordenacao: RECENTES (padrão), MAIOR_NOTA ou MENOR_NOTA. */
    @GET
    public Response findByJogo(@PathParam("id") Long id,
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("pageSize") @DefaultValue("10") int pageSize,
            @QueryParam("ordenacao") @DefaultValue("RECENTES") String ordenacao) {
        var avaliacoes = service.findByJogo(id, page, pageSize, ordenacao);
        return Response.ok(PageResponse.of(avaliacoes, page, pageSize, service.countByJogo(id),
                AvaliacaoMapper::toResponseDTO)).build();
    }

    @GET
    @Path("/resumo")
    public Response resumo(@PathParam("id") Long id) {
        return Response.ok(service.resumo(id)).build();
    }
}
