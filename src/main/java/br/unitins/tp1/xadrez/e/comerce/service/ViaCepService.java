package br.unitins.tp1.xadrez.e.comerce.service;

import br.unitins.tp1.xadrez.e.comerce.DTO.ViaCepResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.client.ViaCepClient;
import io.quarkus.cache.CacheResult;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.faulttolerance.CircuitBreaker;
import org.eclipse.microprofile.faulttolerance.Fallback;
import org.eclipse.microprofile.faulttolerance.Timeout;

@ApplicationScoped
public class ViaCepService {

    @Inject
    ViaCepClient viaCepClient;

    @CacheResult(cacheName = "cep-cache")
    @Timeout(2000)
    @CircuitBreaker(requestVolumeThreshold = 4, failureRatio = 0.5, delay = 10000)
    @Fallback(fallbackMethod = "fallbackBuscarCep")
    public ViaCepResponseDTO consultarCep(String cep) {
        return viaCepClient.consultarCep(cep.replaceAll("\\D", ""));
    }

    public ViaCepResponseDTO fallbackBuscarCep(String cep) {
        ViaCepResponseDTO response = new ViaCepResponseDTO();
        response.setServicoIndisponivel(true);
        return response;
    }
}