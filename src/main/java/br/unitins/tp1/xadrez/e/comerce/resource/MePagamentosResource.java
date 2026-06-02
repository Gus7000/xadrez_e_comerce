package br.unitins.tp1.xadrez.e.comerce.resource;

import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;

import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Endpoints para listar pagamentos do usuário autenticado.
 * Recurso: GET /me/pagamentos
 */
@Path("/me/pagamentos")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MePagamentosResource {

    @Inject
    UsuarioService usuarioService;

    @Inject
    PagamentoRepository pagamentoRepository;

    private Usuario currentUsuario() {
        return usuarioService.obterOuCriarUsuarioLocal();
    }

    /**
     * Lista todos os pagamentos do usuário autenticado (paginado).
     * 
     * @param page número da página (padrão: 0)
     * @param pageSize tamanho da página (padrão: 10)
     * @return lista paginada de pagamentos do usuário
     */
    @GET
    public Response listarMeusPagamentos(
            @QueryParam("page") int page,
            @QueryParam("pageSize") int pageSize) {
        
        Usuario usuario = currentUsuario();
        
        // Valores padrão
        if (page < 0) page = 0;
        if (pageSize <= 0) pageSize = 10;
        
        // Busca pagamentos do usuário
        var pagamentos = pagamentoRepository
            .find("pedido.usuario.id = ?1", Sort.by("dataCadastro").descending(), usuario.getId())
            .page(Page.of(page, pageSize))
            .list();
        
        // Conta total de pagamentos
        long total = pagamentoRepository.count("pedido.usuario.id = ?1", usuario.getId());
        
        // Converte para DTOs
        List<Object> dtos = pagamentos.stream()
            .map(PagamentoMapper::toResponseDTO)
            .collect(Collectors.toList());
        
        // Retorna com headers de paginação
        return Response.ok(dtos)
            .header("X-Total-Count", total)
            .header("X-Page", page)
            .header("X-Page-Size", pageSize)
            .build();
    }
}
