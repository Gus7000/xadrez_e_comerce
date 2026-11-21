package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.JogoXadrezResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.JogoXadrezMapper;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.service.JogoXadrezService;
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
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import br.unitins.tp1.xadrez.e.comerce.DTO.PageResponse;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.QueryParam;
import br.unitins.tp1.xadrez.e.comerce.DTO.ImagemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.ImagemMapper;
import br.unitins.tp1.xadrez.e.comerce.model.DonoImagem;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.service.ImagemService;
import jakarta.ws.rs.PATCH;
import java.net.URI;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;

@Path("/admin/jogo-xadrez")
@Tag(name = "Admin - Jogo Xadrez")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class JogoXadrezResource {

    @Inject
    JogoXadrezService service;

    @Inject
    ImagemService imagemService;

    @GET
    public Response findAll(@QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("pageSize") @DefaultValue("10") int pageSize,
            @QueryParam("q") String q) {
        List<JogoXadrez> lista = service.findAll(page, pageSize, q);

        PageResponse<JogoXadrezResponseDTO> pageResponse = PageResponse.of(
                lista, page, pageSize, service.count(q), JogoXadrezMapper::toResponseDTO);

        return Response.ok(pageResponse).build();
    }

    @GET
    @Path("/find/kit-peca/{kitPecaId}")
    public Response findByKitPeca(@PathParam("kitPecaId") Long kitPecaId) {
        List<JogoXadrezResponseDTO> lista = service.findByKitPeca(kitPecaId)
                .stream()
                .map(JogoXadrezMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/tabuleiro/{tabuleiroId}")
    public Response findByTabuleiro(@PathParam("tabuleiroId") Long tabuleiroId) {
        List<JogoXadrezResponseDTO> lista = service.findByTabuleiro(tabuleiroId)
                .stream()
                .map(JogoXadrezMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        JogoXadrez jogoXadrez = service.findById(id);
        return Response.ok(JogoXadrezMapper.toResponseDTO(jogoXadrez)).build();
    }

    @POST
    @Transactional
    public Response create(@Valid JogoXadrezRequestDTO dto) {
        JogoXadrez criado = service.create(dto);

        return Response.status(201).entity(JogoXadrezMapper.toResponseDTO(criado)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, @Valid JogoXadrezRequestDTO dto) {
        service.update(id, dto);
        
        return Response.noContent().build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        service.delete(id);
        return Response.noContent().build();
    }

    // ---------------------------------------------------------------- imagens

    @POST
    @Path("/{id}/imagens")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    @Operation(summary = "Envia 1 imagem (JPG, PNG ou WebP) para o conjunto; vira WebP até 1200px")
    public Response enviarImagem(@PathParam("id") Long id,
            @RestForm(UploadImagem.CAMPO) List<FileUpload> arquivos) {
        FileUpload arquivo = UploadImagem.unico(arquivos);
        Imagem imagem = imagemService.enviar(DonoImagem.JOGO_XADREZ, id, UploadImagem.bytes(arquivo), arquivo.fileName());
        ImagemResponseDTO dto = ImagemMapper.toResponseDTO(imagem);
        return Response.created(URI.create(dto.url())).entity(dto).build();
    }

    @GET
    @Path("/{id}/imagens")
    public Response listarImagens(@PathParam("id") Long id) {
        return Response.ok(imagemService.listar(DonoImagem.JOGO_XADREZ, id).stream()
                .map(ImagemMapper::toResponseDTO)
                .toList()).build();
    }

    @PATCH
    @Path("/{id}/imagens/{imagemId}/principal")
    public Response definirImagemPrincipal(@PathParam("id") Long id, @PathParam("imagemId") Long imagemId) {
        return Response.ok(ImagemMapper.toResponseDTO(
                imagemService.definirPrincipal(DonoImagem.JOGO_XADREZ, id, imagemId))).build();
    }

    @DELETE
    @Path("/{id}/imagens/{imagemId}")
    public Response excluirImagem(@PathParam("id") Long id, @PathParam("imagemId") Long imagemId) {
        imagemService.excluir(DonoImagem.JOGO_XADREZ, id, imagemId);
        return Response.noContent().build();
    }
}
