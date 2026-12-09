package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.MePedidoRequestDTO;

import br.unitins.tp1.xadrez.e.comerce.mapper.PedidoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;

import br.unitins.tp1.xadrez.e.comerce.service.PedidoService;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.NotFoundException;
import io.quarkus.security.identity.SecurityIdentity;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/me/pedidos")
@Tag(name = "Me - Pedido")
@Produces(MediaType.APPLICATION_JSON)
// Sem @Consumes na classe: só as rotas com corpo exigem JSON (cancelar não tem corpo).
@RolesAllowed("CLIENTE")
public class MePedidoResource {

    @Inject
    SecurityIdentity securityIdentity;

    @Inject
    UsuarioService usuarioService;

    @Inject
    PedidoService pedidoService;

    @Inject
    PagamentoService pagamentoService;

    private Usuario currentUsuario() {
        return usuarioService.obterOuCriarUsuarioLocal();
    }

    @GET
    public Response listMyPedidos(@QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("size") @DefaultValue("20") int size) {
        Usuario usuario = currentUsuario();
        List<Pedido> pedidos = pedidoService.findByUsuarioId(usuario.getId(), page, size);
        return Response.ok(pedidos.stream().map(PedidoMapper::toResponseDTO).toList()).build();
    }

    @GET
    @Path("/{id}")
    public Response getMyPedido(@PathParam("id") Long id) {
        Usuario usuario = currentUsuario();
        Pedido pedido = pedidoService.findById(id);
        if (pedido.getUsuario() == null || !pedido.getUsuario().getId().equals(usuario.getId())) {
            throw new NotFoundException("Pedido não encontrado");
        }
        return Response.ok(PedidoMapper.toResponseDTO(pedido)).build();
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response createMyPedido(@Valid MePedidoRequestDTO dto) {
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        if (!usuario.isCadastroCompleto()) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity("É necessário completar o cadastro antes de fazer um pedido.")
                    .build();
        }

        PedidoRequestDTO createDto = new PedidoRequestDTO(
                usuario.getId(),
                dto.items(),
                dto.enderecoId(),
                dto.cupomCodigo());

        Pedido created = pedidoService.create(createDto);
        return Response.status(Response.Status.CREATED).entity(PedidoMapper.toResponseDTO(created)).build();
    }

    /**
     * Mesmo corpo do POST /me/pedidos. Devolve os valores calculados pelo mesmo código do
     * pedido real e as pendências que ainda impedem finalizar. Não grava pedido, não baixa
     * estoque e não usa o cupom.
     */
    @POST
    @Path("/previa")
    @Consumes(MediaType.APPLICATION_JSON)
    @Operation(summary = "Prévia do checkout: totais e pendências, sem gravar nada")
    public Response previa(@Valid @NotNull(message = "O corpo da requisição é obrigatório") MePedidoRequestDTO dto) {
        Usuario usuario = currentUsuario();
        return Response.ok(pedidoService.previa(usuario, dto)).build();
    }

    @POST
    @Path("/{id}/cancelar")
    public Response cancelarMeuPedido(@PathParam("id") Long id) {
        Usuario usuario = currentUsuario();
        pedidoService.cancel(usuario.getId(), id);
        return Response.noContent().build();
    }
}
