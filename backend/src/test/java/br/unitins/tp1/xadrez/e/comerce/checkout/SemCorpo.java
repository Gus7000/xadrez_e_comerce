package br.unitins.tp1.xadrez.e.comerce.checkout;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import io.restassured.RestAssured;

/**
 * POST sem corpo pelo HttpClient do JDK. Não use RestAssured aqui: ele acrescenta um
 * Content-Type padrão mesmo sem corpo, e o teste deixaria de representar o front.
 */
final class SemCorpo {

    private SemCorpo() {
    }

    /** contentType null = requisição sem o header Content-Type. */
    static int post(String rota, String contentType) throws Exception {
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create("http://localhost:" + RestAssured.port + rota))
                .POST(HttpRequest.BodyPublishers.noBody());
        if (contentType != null) {
            req.header("Content-Type", contentType);
        }
        HttpRequest pronta = req.build();
        if (contentType == null && pronta.headers().firstValue("Content-Type").isPresent()) {
            throw new IllegalStateException("a requisição deveria sair sem Content-Type");
        }
        return HttpClient.newHttpClient().send(pronta, HttpResponse.BodyHandlers.discarding()).statusCode();
    }
}
