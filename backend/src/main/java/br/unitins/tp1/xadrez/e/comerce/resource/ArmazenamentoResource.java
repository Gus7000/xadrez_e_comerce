package br.unitins.tp1.xadrez.e.comerce.resource;

import java.time.Duration;

import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.ReconciliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.service.ReconciliacaoArmazenamentoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.constraints.Min;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;

@Path("/admin/armazenamento")
@Tag(name = "Admin - Armazenamento")
@RolesAllowed("ADMIN")
@Produces(MediaType.APPLICATION_JSON)
public class ArmazenamentoResource {

    @Inject
    ReconciliacaoArmazenamentoService reconciliacao;

    @POST
    @Path("/reconciliar")
    @Operation(summary = "Apaga do bucket os arquivos sem registro na tabela imagem",
            description = "Sem parâmetro usa a idade mínima configurada (24h). Com idadeMinimaMinutos=0 "
                    + "considera todos os objetos sem registro, inclusive os recentes.")
    public ReconciliacaoResponseDTO reconciliar(
            @QueryParam("idadeMinimaMinutos") @Min(value = 0, message = "A idade mínima não pode ser negativa")
            Long idadeMinimaMinutos) {
        return idadeMinimaMinutos == null
                ? reconciliacao.reconciliar()
                : reconciliacao.reconciliar(Duration.ofMinutes(idadeMinimaMinutos));
    }
}
