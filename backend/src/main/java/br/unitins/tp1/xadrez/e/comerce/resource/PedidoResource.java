package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PageResponse;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.PedidoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.service.PedidoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/admin/pedidos")
@Tag(name = "Admin - Pedido")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class PedidoResource {

    @Inject
    PedidoService service;

    @GET
    public Response findAll(@QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("pageSize") @DefaultValue("10") int pageSize) {
        List<Pedido> pedidos = service.findAll(page, pageSize);

        PageResponse<PedidoResponseDTO> pageResponse = PageResponse.of(
                pedidos, page, pageSize, service.count(), PedidoMapper::toResponseDTO);

        return Response.ok(pageResponse).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Pedido pedido = service.findById(id);
        return Response.ok(PedidoMapper.toResponseDTO(pedido)).build();
    }

}
