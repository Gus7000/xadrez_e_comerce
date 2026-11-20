package br.unitins.tp1.xadrez.e.comerce.resource;

import br.unitins.tp1.xadrez.e.comerce.DTO.ViaCepResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.service.ViaCepService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/ceps")
@Tag(name = "Consulta CEP")
@Produces(MediaType.APPLICATION_JSON)
public class ViaCepResource {

    @Inject
    ViaCepService viaCepService;

    @GET
    @Path("/{cep}")
    @RolesAllowed({"CLIENTE", "ADMIN"})
    public Response consultarCep(@PathParam("cep") String cep) {
        ViaCepResponseDTO response = viaCepService.consultarCep(cep);
        return Response.ok(response).build();
    }
}