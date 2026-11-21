package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.MeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.ImagemMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.service.ImagemService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/me")
@Tag(name = "Me - Usuário")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MeResource {

    @Inject
    UsuarioService usuarioService;

    @Inject
    ImagemService imagemService;

    @GET
    public Response me() {
        MeResponseDTO response = usuarioService.obterMeuPerfil();
        return Response.ok(response).build();
    }

    @PUT
    @Path("/foto")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    @Operation(summary = "Envia/troca a foto de perfil (JPG, PNG ou WebP; vira WebP até 1200px). A antiga é apagada")
    public Response enviarFoto(@RestForm(UploadImagem.CAMPO) List<FileUpload> arquivos) {
        FileUpload arquivo = UploadImagem.unico(arquivos);
        Long usuarioId = usuarioService.obterOuCriarUsuarioLocal().getId();
        Imagem foto = imagemService.enviarFotoUsuario(usuarioId, UploadImagem.bytes(arquivo), arquivo.fileName());
        return Response.ok(ImagemMapper.toResponseDTO(foto)).build();
    }

    @DELETE
    @Path("/foto")
    @Operation(summary = "Remove a foto de perfil (204 também quando não havia foto)")
    public Response removerFoto() {
        imagemService.removerFotoUsuario(usuarioService.obterOuCriarUsuarioLocal().getId());
        return Response.noContent().build();
    }
}
