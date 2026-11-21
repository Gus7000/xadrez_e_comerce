package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.repository.FabricanteRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.MaterialRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.TabuleiroRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class TabuleiroServiceImpl implements TabuleiroService {

    @Inject
    TabuleiroRepository repository;

    @Inject
    MaterialRepository materialRepository;

    @Inject
    FabricanteRepository fabricanteRepository;

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    @Inject
    ImagemService imagemService;

    @Override
    public List<Tabuleiro> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Tabuleiro findById(Long id) {
        Tabuleiro tabuleiro = repository.findById(id);

        if (tabuleiro == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        return tabuleiro;
    }

    @Override
    public List<Tabuleiro> findByTamanho(String tamanho) {
        return repository.findByTamanho(tamanho).list();
    }

    @Override
    public List<Tabuleiro> findByMaterial(Long materialId) {
        return repository.findByMaterial(materialId).list();
    }

    @Override
    public Tabuleiro create(TabuleiroRequestDTO dto) {
        var material = materialRepository.findById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }

        var fabricante = fabricanteRepository.findById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        Tabuleiro tabuleiro = new Tabuleiro();
        tabuleiro.setTamanho(dto.tamanho());
        tabuleiro.setCustoProducao(dto.custoProducao());
        tabuleiro.setMaterial(material);
        tabuleiro.setFabricante(fabricante);

        repository.persist(tabuleiro);
        return tabuleiro;
    }

    @Override
    public void update(Long id, TabuleiroRequestDTO dto) {
        Tabuleiro entidade = repository.findById(id);

        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        var material = materialRepository.findById(dto.materialId());
        if (material == null) {
            throw new NotFoundException("Material não encontrado");
        }

        var fabricante = fabricanteRepository.findById(dto.fabricanteId());
        if (fabricante == null) {
            throw new NotFoundException("Fabricante não encontrado");
        }

        entidade.setTamanho(dto.tamanho());
        entidade.setCustoProducao(dto.custoProducao());
        entidade.setMaterial(material);
        entidade.setFabricante(fabricante);
    }

    @Override
    public void delete(Long id) {
        Tabuleiro entidade = repository.findById(id);

        if (entidade == null) {
            throw new NotFoundException("Tabuleiro não encontrado");
        }

        long conjuntos = jogoXadrezRepository.contarPorTabuleiro(id);
        if (conjuntos > 0) {
            throw new WebApplicationException("Não é possível excluir o tabuleiro: ele é usado por " + conjuntos
                    + " conjunto(s). Troque o tabuleiro desses conjuntos ou exclua-os antes.", Response.Status.CONFLICT);
        }

        imagemService.descartar(entidade.getImagens());
        entidade.getImagens().clear();
        repository.delete(entidade);
    }

    @Override
    public List<Tabuleiro> findAll(int page, int pageSize, String q) {
        return repository.buscar(q).page(page, pageSize).list();
    }

    @Override
    public long count(String q) {
        return repository.contar(q);
    }
}
