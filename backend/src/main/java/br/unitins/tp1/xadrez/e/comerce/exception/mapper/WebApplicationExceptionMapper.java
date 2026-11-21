package br.unitins.tp1.xadrez.e.comerce.exception.mapper;

import br.unitins.tp1.xadrez.e.comerce.exception.ProblemDetails;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

/**
 * Mapper genérico: qualquer {@link WebApplicationException} sem mapper próprio
 * vira Problem Details com o status da própria exceção (409, 413, 415, 503...).
 * Os mappers específicos (NotFound, BadRequest) continuam valendo, porque o
 * JAX-RS escolhe sempre o mapper do tipo mais próximo da exceção.
 */
@Provider
public class WebApplicationExceptionMapper implements ExceptionMapper<WebApplicationException> {

    static final String TYPE_BASE = "https://example.com/problems/http-";

    @Context
    UriInfo uriInfo;

    @Override
    public Response toResponse(WebApplicationException exception) {
        Response original = exception.getResponse();
        int status = original != null ? original.getStatus() : 500;
        Response.StatusType statusType = Response.Status.fromStatusCode(status);
        String title = statusType != null ? statusType.getReasonPhrase()
                : (original != null ? original.getStatusInfo().getReasonPhrase() : "Erro");

        String instancePath = uriInfo != null ? uriInfo.getRequestUri().getPath() : null;
        if (instancePath != null && !instancePath.startsWith("/")) {
            instancePath = "/" + instancePath;
        }

        ProblemDetails problem = new ProblemDetails(
                TYPE_BASE + status,
                title,
                status,
                exception.getMessage(),
                instancePath);

        Response.ResponseBuilder builder = Response.status(status);
        // Mantém cabeçalhos relevantes da resposta original (ex.: Allow no 405).
        if (original != null) {
            original.getHeaders().forEach((nome, valores) -> {
                if (!descreveCorpo(nome)) {
                    valores.forEach(v -> builder.header(nome, v));
                }
            });
        }
        return builder
                .type(MediaType.valueOf("application/problem+json"))
                .entity(problem)
                .build();
    }

    // Content-Type/Length descrevem o corpo original, não o Problem Details.
    private static boolean descreveCorpo(String nome) {
        return "Content-Type".equalsIgnoreCase(nome) || "Content-Length".equalsIgnoreCase(nome);
    }
}
