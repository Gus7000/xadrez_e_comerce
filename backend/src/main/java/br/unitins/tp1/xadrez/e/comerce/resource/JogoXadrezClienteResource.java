package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ResumoAvaliacoes;
import br.unitins.tp1.xadrez.e.comerce.mapper.JogoXadrezMapper;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import br.unitins.tp1.xadrez.e.comerce.service.JogoXadrezService;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/cliente/jogo-xadrez")
@Tag(name = "Cliente - Jogo Xadrez")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class JogoXadrezClienteResource {

    @Inject
    JogoXadrezService service;

    @Inject
    AvaliacaoService avaliacaoService;

    /** Média e total das avaliações vêm de uma consulta agregada para a lista inteira (sem N+1). */
    private List<JogoXadrezClienteResponseDTO> paraCliente(List<JogoXadrez> jogos) {
        Map<Long, ResumoAvaliacoes> resumos = avaliacaoService.resumosPorJogos(jogos.stream().map(JogoXadrez::getId).toList());
        return jogos.stream().map(j -> JogoXadrezMapper.toClienteResponseDTO(j, resumos.get(j.getId()))).toList();
    }

    @GET
    public Response findAll() {
        return Response.ok(paraCliente(service.findAll())).build();
    }

    @GET
    @Path("/find/kit-peca/{kitPecaId}")
    public Response findByKitPeca(@PathParam("kitPecaId") Long kitPecaId) {
        return Response.ok(paraCliente(service.findByKitPeca(kitPecaId))).build();
    }

    @GET
    @Path("/find/tabuleiro/{tabuleiroId}")
    public Response findByTabuleiro(@PathParam("tabuleiroId") Long tabuleiroId) {
        return Response.ok(paraCliente(service.findByTabuleiro(tabuleiroId))).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        JogoXadrez jogoXadrez = service.findById(id);
        ResumoAvaliacoes resumo = avaliacaoService.resumosPorJogos(List.of(id)).get(id);
        return Response.ok(JogoXadrezMapper.toClienteResponseDTO(jogoXadrez, resumo)).build();
    }

}