package br.unitins.tp1.xadrez.e.comerce.resource;

import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/admin/pagamentos")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class PagamentoResource {

    @Inject
    PagamentoService service;

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Pagamento pagamento = service.findById(id);
        return Response.ok(PagamentoMapper.toResponseDTO(pagamento)).build();
    }

    /**
     * Endpoint ADMIN: Simula a confirmação/aprovação de um pagamento.
     * Transição: PENDENTE → AUTORIZADO, Pedido: AGUARDANDO_PAGAMENTO → PAGO
     */
    @POST
    @Path("/pedidos/{pedidoId}/simular-confirmar")
    public Response simularConfirmacao(@PathParam("pedidoId") Long pedidoId) {
        service.simularConfirmacao(pedidoId);
        return Response.noContent().build();
    }

    /**
     * Endpoint ADMIN: Simula a recusa de um pagamento.
     * Transição: PENDENTE → RECUSADO, Pedido permanece AGUARDANDO_PAGAMENTO
     */
    @POST
    @Path("/pedidos/{pedidoId}/simular-recusar")
    public Response simularRecusa(@PathParam("pedidoId") Long pedidoId) {
        service.simularRecusa(pedidoId);
        return Response.noContent().build();
    }

    /**
     * Endpoint ADMIN: Simula o estorno de um pagamento.
     * Transição: AUTORIZADO → ESTORNADO, Pedido: PAGO → CANCELADO
     */
    @POST
    @Path("/pedidos/{pedidoId}/simular-estornar")
    public Response simularEstorno(@PathParam("pedidoId") Long pedidoId) {
        service.simularEstorno(pedidoId);
        return Response.noContent().build();
    }
}

