package br.unitins.tp1.xadrez.e.comerce.exception.mapper;

import jakarta.annotation.security.PermitAll;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.ServiceUnavailableException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

/** Resource que só existe nos testes, para disparar cada tipo de exceção. */
@Path("/teste-erros")
@PermitAll
public class ErrosTesteResource {

    @GET
    @Path("/{tipo}")
    public String lancar(@PathParam("tipo") String tipo) {
        switch (tipo) {
            case "conflito" -> throw new WebApplicationException("Já existe pagamento para este pedido", Response.Status.CONFLICT);
            case "grande" -> throw new WebApplicationException("A imagem enviada ultrapassa o limite de 20 MB.", 413);
            case "indisponivel" -> throw new ServiceUnavailableException("Armazenamento fora do ar");
            case "nao-encontrado" -> throw new NotFoundException("Imagem não encontrada");
            case "requisicao-ruim" -> throw new BadRequestException("Parâmetro inválido");
            case "com-header" -> throw new WebApplicationException("Tente mais tarde",
                    Response.status(429).header("Retry-After", "30").build());
            default -> {
                return "ok";
            }
        }
    }
}
