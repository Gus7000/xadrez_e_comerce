package br.unitins.tp1.xadrez.e.comerce.client;

import br.unitins.tp1.xadrez.e.comerce.DTO.ViaCepResponseDTO;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@ApplicationScoped
public class ViaCepClient {

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "viacep.api.url")
    String baseUrl;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(2))
            .build();

    public ViaCepResponseDTO consultarCep(String cep) {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/ws/" + cep + "/json"))
                .timeout(Duration.ofSeconds(2))
                .header("Accept", "application/json")
                .GET()
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new IllegalStateException("ViaCEP retornou HTTP " + response.statusCode());
            }
            return objectMapper.readValue(response.body(), ViaCepResponseDTO.class);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Consulta ao ViaCEP interrompida", exception);
        } catch (IOException exception) {
            throw new IllegalStateException("Falha ao consultar o ViaCEP", exception);
        }
    }
}