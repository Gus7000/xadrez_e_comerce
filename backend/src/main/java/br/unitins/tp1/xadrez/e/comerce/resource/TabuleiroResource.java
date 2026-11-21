package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.TabuleiroMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.service.TabuleiroService;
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

@Path("/admin/tabuleiro")
@Tag(name = "Admin - Tabuleiro")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class TabuleiroResource {

    @Inject
    TabuleiroService service;

    @Inject
    ImagemService imagemService;

    @GET
    public Response findAll(@QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("pageSize") @DefaultValue("10") int pageSize,
            @QueryParam("q") String q) {
        List<Tabuleiro> lista = service.findAll(page, pageSize, q);

        PageResponse<TabuleiroResponseDTO> pageResponse = PageResponse.of(
                lista, page, pageSize, service.count(q), TabuleiroMapper::toResponseDTO);

        return Response.ok(pageResponse).build();
    }

    @GET
    @Path("/find/tamanho/{tamanho}")
    public Response findByTamanho(@PathParam("tamanho") String tamanho) {
        List<TabuleiroResponseDTO> lista = service.findByTamanho(tamanho)
                .stream()
                .map(TabuleiroMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/material/{materialId}")
    public Response findByMaterial(@PathParam("materialId") Long materialId) {
        List<TabuleiroResponseDTO> lista = service.findByMaterial(materialId)
                .stream()
                .map(TabuleiroMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Tabuleiro tabuleiro = service.findById(id);
        return Response.ok(TabuleiroMapper.toResponseDTO(tabuleiro)).build();
    }

    @POST
    @Transactional
    public Response create(@Valid TabuleiroRequestDTO dto) {
        Tabuleiro criado = service.create(dto);
        return Response.status(201).entity(TabuleiroMapper.toResponseDTO(criado)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, @Valid TabuleiroRequestDTO dto) {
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
    @Operation(summary = "Envia 1 imagem (JPG, PNG ou WebP) para o tabuleiro; vira WebP até 1200px")
    public Response enviarImagem(@PathParam("id") Long id,
            @RestForm(UploadImagem.CAMPO) List<FileUpload> arquivos) {
        FileUpload arquivo = UploadImagem.unico(arquivos);
        Imagem imagem = imagemService.enviar(DonoImagem.TABULEIRO, id, UploadImagem.bytes(arquivo), arquivo.fileName());
        ImagemResponseDTO dto = ImagemMapper.toResponseDTO(imagem);
        return Response.created(URI.create(dto.url())).entity(dto).build();
    }

    @GET
    @Path("/{id}/imagens")
    public Response listarImagens(@PathParam("id") Long id) {
        return Response.ok(imagemService.listar(DonoImagem.TABULEIRO, id).stream()
                .map(ImagemMapper::toResponseDTO)
                .toList()).build();
    }

    @PATCH
    @Path("/{id}/imagens/{imagemId}/principal")
    public Response definirImagemPrincipal(@PathParam("id") Long id, @PathParam("imagemId") Long imagemId) {
        return Response.ok(ImagemMapper.toResponseDTO(
                imagemService.definirPrincipal(DonoImagem.TABULEIRO, id, imagemId))).build();
    }

    @DELETE
    @Path("/{id}/imagens/{imagemId}")
    public Response excluirImagem(@PathParam("id") Long id, @PathParam("imagemId") Long imagemId) {
        imagemService.excluir(DonoImagem.TABULEIRO, id, imagemId);
        return Response.noContent().build();
    }
}
