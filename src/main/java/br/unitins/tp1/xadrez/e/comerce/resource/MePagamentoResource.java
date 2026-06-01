package br.unitins.tp1.xadrez.e.comerce.resource;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.NotFoundException;
import io.quarkus.security.identity.SecurityIdentity;

@Path("/me/pedidos/{idPedido}/pagamento")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MePagamentoResource {

    @Inject
    SecurityIdentity securityIdentity;

    @Inject
    UsuarioService usuarioService;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    PedidoRepository pedidoRepository;

    private Usuario currentUsuario() {
        return usuarioService.obterOuCriarUsuarioLocal();
    }

    /**
     * Retorna o pagamento de um pedido específico (verificando ownership).
     */
    @GET
    public Response getMyPagamento(@PathParam("idPedido") Long idPedido) {
        Usuario usuario = currentUsuario();
        
        // Verifica se o pedido pertence ao usuário
        Pedido pedido = pedidoRepository.findById(idPedido);
        if (pedido == null || !pedido.getUsuario().getId().equals(usuario.getId())) {
            throw new NotFoundException("Pedido não encontrado");
        }

        Pagamento pagamento = pagamentoService.findByPedidoId(idPedido);
        return Response.ok(PagamentoMapper.toResponseDTO(pagamento)).build();
    }

    /**
     * Processa um novo pagamento para um pedido.
     * Recebe um DTO polimórfico (PagamentoPixDTO, PagamentoBoletoDTO, etc).
     * Retorna o pagamento criado com dados gerados (PIX QR code, boleto linha, etc).
     * 
     * Endpoint: POST /me/pedidos/{idPedido}/pagamento
     */
    @POST
    @Produces(MediaType.APPLICATION_JSON)
    public Response processarPagamento(
            @PathParam("idPedido") Long idPedido,
            @Valid PagamentoDTO dto) {
        
        Usuario usuario = currentUsuario();
        
        // Verifica se o pedido pertence ao usuário
        Pedido pedido = pedidoRepository.findById(idPedido);
        if (pedido == null || !pedido.getUsuario().getId().equals(usuario.getId())) {
            throw new NotFoundException("Pedido não encontrado");
        }

        // Processa o pagamento
        Pagamento pagamento = pagamentoService.processarPagamento(idPedido, dto);
        
        // Retorna 201 CREATED com o pagamento gerado
        return Response.status(Response.Status.CREATED)
                .entity(PagamentoMapper.toResponseDTO(pagamento))
                .build();
    }
}
