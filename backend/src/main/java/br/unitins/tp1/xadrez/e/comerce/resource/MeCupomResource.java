package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.CupomValidacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.PedidoService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/me/cupons")
@Tag(name = "Me - Cupom")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MeCupomResource {

    @Inject
    UsuarioService usuarioService;

    @Inject
    PedidoService pedidoService;

    /** Valida o cupom para o carrinho com as regras do pedido real. Não grava nada nem conta uso. */
    @POST
    @Path("/validar")
    @Operation(summary = "Valida um cupom para os itens do carrinho e calcula o desconto")
    public Response validar(@Valid @NotNull(message = "O corpo da requisição é obrigatório") CupomValidacaoRequestDTO dto) {
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();
        return Response.ok(pedidoService.validarCupom(usuario, dto)).build();
    }
}
