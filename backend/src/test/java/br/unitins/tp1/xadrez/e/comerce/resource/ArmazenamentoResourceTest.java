package br.unitins.tp1.xadrez.e.comerce.resource;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;

import org.junit.jupiter.api.Test;

import br.unitins.tp1.xadrez.e.comerce.DTO.ReconciliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.service.ReconciliacaoArmazenamentoService;
import io.quarkus.test.InjectMock;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.security.TestSecurity;
import jakarta.ws.rs.ServiceUnavailableException;

@QuarkusTest
class ArmazenamentoResourceTest {

    private static final String ROTA = "/admin/armazenamento/reconciliar";

    @InjectMock
    ReconciliacaoArmazenamentoService reconciliacao;

    @Test
    void semTokenDevolve401() {
        given().when().post(ROTA).then().statusCode(401);
        verify(reconciliacao, never()).reconciliar();
    }

    @Test
    @TestSecurity(user = "cliente", roles = "CLIENTE")
    void semAdminDevolve403() {
        given().when().post(ROTA).then().statusCode(403);
        verify(reconciliacao, never()).reconciliar();
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void semParametroUsaIdadePadrao() {
        when(reconciliacao.reconciliar()).thenReturn(new ReconciliacaoResponseDTO(10, 2, 3));

        given().when().post(ROTA).then().statusCode(200)
                .body("verificados", equalTo(10))
                .body("ignorados", equalTo(2))
                .body("apagados", equalTo(3));
        verify(reconciliacao, never()).reconciliar(any(Duration.class));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void idadeMinimaInformadaEmMinutos() {
        when(reconciliacao.reconciliar(Duration.ZERO)).thenReturn(new ReconciliacaoResponseDTO(2, 0, 1));

        given().queryParam("idadeMinimaMinutos", 0).when().post(ROTA).then().statusCode(200)
                .body("apagados", equalTo(1));
        verify(reconciliacao).reconciliar(Duration.ZERO);
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void idadeNegativaDevolve422() {
        given().queryParam("idadeMinimaMinutos", -5).when().post(ROTA).then().statusCode(422)
                .body("errors[0].message", equalTo("A idade mínima não pode ser negativa"));
        verify(reconciliacao, never()).reconciliar(any(Duration.class));
    }

    @Test
    @TestSecurity(user = "admin", roles = "ADMIN")
    void storageForaDoArDevolve503() {
        when(reconciliacao.reconciliar()).thenThrow(new ServiceUnavailableException("indisponível"));

        given().when().post(ROTA).then().statusCode(503);
    }
}
