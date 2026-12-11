package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.List;
import java.util.stream.Collectors;

import br.unitins.tp1.xadrez.e.comerce.DTO.EnderecoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.EnderecoMapper;
import br.unitins.tp1.xadrez.e.comerce.mapper.UsuarioMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Imagem;
import br.unitins.tp1.xadrez.e.comerce.DTO.MeResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.UsuarioPerfilUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.AvaliacaoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;
import br.unitins.tp1.xadrez.e.comerce.validation.CpfValidator;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.PersistenceException;
import jakarta.transaction.Status;
import jakarta.transaction.Synchronization;
import jakarta.transaction.TransactionSynchronizationRegistry;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.hibernate.exception.ConstraintViolationException;
import org.jboss.logging.Logger;
import org.keycloak.representations.idm.UserRepresentation;

@ApplicationScoped
public class UsuarioServiceImpl implements UsuarioService {

    @Inject
    AvaliacaoRepository avaliacaoRepository;

    @Inject
    UsuarioRepository repository;

    @Inject
    JsonWebToken jwt;

    @Inject
    EnderecoRepository enderecoRepository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    KeycloakAdminService keycloakAdminService;

    @Inject
    ImagemService imagemService;

    @Inject
    TransactionSynchronizationRegistry transactionRegistry;

    private static final Logger LOG = Logger.getLogger(UsuarioServiceImpl.class);

    static final String CPF_DUPLICADO = "Este CPF já está cadastrado em outra conta.";

    @Override
    public List<Usuario> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Usuario findById(Long id) {
        Usuario usuario = repository.findById(id);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        return usuario;
    }

    @Override
    public Usuario findByEmail(String email) {
        Usuario usuario = repository.findByEmail(email);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        return usuario;
    }

    @Override
    public Usuario findByKeycloakId(String keycloakId) {
        Usuario usuario = repository.findByKeycloakId(keycloakId);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        return usuario;
    }

    @Override
    @Transactional
    public Usuario localizarOuCriarPorKeycloak(UserRepresentation keycloakUser) {
        if (keycloakUser == null) {
            return null;
        }

        String keycloakId = keycloakUser.getId();
        String email = keycloakUser.getEmail();
        String nome = extrairNomeKeycloak(keycloakUser);

        Usuario usuario = null;
        if (keycloakId != null && !keycloakId.isBlank()) {
            usuario = repository.findByKeycloakId(keycloakId);
        }

        if (usuario == null && email != null && !email.isBlank()) {
            usuario = repository.findByEmail(email);
        }

        if (usuario == null) {
            Usuario novoUsuario = new Usuario();
            novoUsuario.setKeycloakId(keycloakId);
            novoUsuario.setEmail(email);
            novoUsuario.setNome(nome);
            novoUsuario.setCadastroCompleto(false);
            repository.persist(novoUsuario);
            repository.flush();
            return novoUsuario;
        }

        if ((usuario.getKeycloakId() == null || usuario.getKeycloakId().isBlank()) && keycloakId != null && !keycloakId.isBlank()) {
            usuario.setKeycloakId(keycloakId);
        }

        if ((usuario.getEmail() == null || usuario.getEmail().isBlank()) && email != null && !email.isBlank()) {
            usuario.setEmail(email);
        }

        if ((usuario.getNome() == null || usuario.getNome().isBlank()) && nome != null && !nome.isBlank()) {
            usuario.setNome(nome);
        }

        return usuario;
    }

    private String extrairNomeKeycloak(UserRepresentation keycloakUser) {
        if (keycloakUser == null) {
            return null;
        }

        if (keycloakUser.getAttributes() != null) {
            List<String> nomeAttr = keycloakUser.getAttributes().get("nome");
            if (nomeAttr != null && !nomeAttr.isEmpty() && nomeAttr.get(0) != null && !nomeAttr.get(0).isBlank()) {
                return nomeAttr.get(0);
            }
        }

        return keycloakUser.getFirstName();
    }

    @Override
    @Transactional
    public Usuario obterOuCriarUsuarioLocal() {
        String keycloakId = jwt.getSubject();
        Usuario usuario = repository.findByKeycloakId(keycloakId);

        if (usuario != null) {
            // recalcula cadastroCompleto: se já não estiver marcado e
            // o usuário tiver pelo menos um endereço e os dados pessoais preenchidos,
            // marca como completo
            if (!usuario.isCadastroCompleto()) {
                boolean temEndereco = enderecoRepository.findByUsuarioId(usuario.getId()).firstResult() != null;

                if (temEndereco && usuario.dadosPessoaisCompletos()) {
                    usuario.setCadastroCompleto(true);
                    repository.flush();
                }
            }

            return usuario;
        }

        Usuario novoUsuario = new Usuario();
        novoUsuario.setKeycloakId(keycloakId);
        novoUsuario.setEmail((String) jwt.getClaim("email"));
        novoUsuario.setNome(extrairNomeDoJwt());
        novoUsuario.setCadastroCompleto(false);

        repository.persist(novoUsuario);
        repository.flush();

        return novoUsuario;
    }

    @Override
    @Transactional
    public MeResponseDTO obterMeuPerfil() {
        Usuario usuario = obterOuCriarUsuarioLocal();

        List<EnderecoResponseDTO> enderecos = usuario.getEnderecos()
                .stream()
                .map(EnderecoMapper::toResponseDTO)
                .collect(Collectors.toList());

        String nome = usuario.getNome();
        if (nome == null || nome.isBlank()) {
            nome = extrairNomeDoJwt();
        }

        return UsuarioMapper.toMeResponseDTO(usuario, nome, enderecos);
    }

    @Override
    @Transactional
    public Usuario atualizarPerfil(UsuarioPerfilUpdateDTO dto) {
        Usuario usuario = obterOuCriarUsuarioLocal();

        // Grava só os dígitos: "123.456.789-09" e "12345678909" são o mesmo CPF para o unique.
        String cpf = CpfValidator.somenteDigitos(dto.cpf());
        if (repository.existeCpfEmOutraConta(cpf, usuario.getId())) {
            throw cpfDuplicado();
        }

        String nomeAnterior = usuario.getNome();
        usuario.setNome(dto.nome());
        usuario.setCpf(cpf);
        usuario.setTelefone(dto.telefone());

        boolean temEndereco = enderecoRepository.findByUsuarioId(usuario.getId()).firstResult() != null;
        usuario.setCadastroCompleto(usuario.dadosPessoaisCompletos() && temEndereco);

        // 1) Banco primeiro: o flush executa o UPDATE agora, e uma violação de unique
        //    (corrida entre duas contas) vira 409 antes de qualquer chamada ao Keycloak.
        gravarPerfil();

        // 2) Keycloak só depois de o banco aceitar. Se ele falhar, a exceção desfaz o banco.
        sincronizarNomeNoKeycloak(usuario.getKeycloakId(), nomeAnterior, dto.nome());

        return usuario;
    }

    private void gravarPerfil() {
        try {
            repository.flush();
        } catch (PersistenceException e) {
            if (violouUnique(e)) {
                throw cpfDuplicado();
            }
            throw e;
        }
    }

    private static boolean violouUnique(Throwable e) {
        for (Throwable causa = e; causa != null; causa = causa.getCause()) {
            if (causa instanceof ConstraintViolationException) {
                return true;
            }
        }
        return false;
    }

    private static WebApplicationException cpfDuplicado() {
        return new WebApplicationException(CPF_DUPLICADO, Response.Status.CONFLICT);
    }

    private void sincronizarNomeNoKeycloak(String keycloakId, String nomeAnterior, String nomeNovo) {
        if (keycloakId == null || keycloakId.isBlank()) {
            return;
        }

        try {
            keycloakAdminService.atualizarNomeUsuario(keycloakId, nomeNovo);
        } catch (RuntimeException e) {
            LOG.warnf(e, "Falha ao atualizar o nome no Keycloak (usuário %s); perfil não foi alterado", keycloakId);
            throw new WebApplicationException(
                    "Não foi possível atualizar seu perfil agora. Tente novamente em instantes.",
                    Response.Status.BAD_GATEWAY);
        }

        // Se o commit falhar depois daqui, devolve o nome antigo ao Keycloak.
        transactionRegistry.registerInterposedSynchronization(new Synchronization() {
            @Override
            public void beforeCompletion() {
                // nada a fazer antes do commit
            }

            @Override
            public void afterCompletion(int status) {
                if (status == Status.STATUS_COMMITTED) {
                    return;
                }
                try {
                    keycloakAdminService.atualizarNomeUsuario(keycloakId, nomeAnterior);
                } catch (RuntimeException e) {
                    LOG.errorf(e, "Commit do perfil falhou e o nome no Keycloak não pôde ser desfeito (usuário %s)",
                            keycloakId);
                }
            }
        });
    }

    @Override
    @Transactional
    public void delete(Long id) {
        delete(String.valueOf(id));
    }

    @Override
    @Transactional
    public void delete(String identificador) {
        Usuario usuario = localizarUsuarioParaAdmin(identificador);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        if (pedidoRepository.existeEmAndamentoPorUsuarioId(usuario.getId())) {
            throw new WebApplicationException(
                    "Não é possível remover usuário com pedido em andamento",
                    Response.Status.CONFLICT);
        }

        if (usuario.getKeycloakId() != null) {
            if (keycloakAdminService.possuiRoleRealm(usuario.getKeycloakId(), "ADMIN")
                    && keycloakAdminService.countUsersWithRealmRole("ADMIN") <= 1) {
                throw new WebApplicationException(
                        "Não é possível remover o último administrador",
                        Response.Status.BAD_REQUEST);
            }
            keycloakAdminService.deletarUsuario(usuario.getKeycloakId());
        }

        // Avaliações são do usuário (FK avaliacao.usuario_id): saem junto, na mesma transação.
        avaliacaoRepository.deleteByUsuario(usuario.getId());

        // A foto sai junto (banco agora, storage depois do commit): nada de imagem órfã.
        Imagem foto = usuario.getFoto();
        repository.delete(usuario);
        if (foto != null) {
            imagemService.descartar(List.of(foto));
        }
    }

    @Override
    @Transactional
    public void promoteToAdmin(Long id) {
        promoteToAdmin(String.valueOf(id));
    }

    @Override
    @Transactional
    public void promoteToAdmin(String identificador) {
        Usuario usuario = localizarUsuarioParaAdmin(identificador);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        try {
            String kcId = usuario.getKeycloakId();
            if (kcId == null || kcId.isBlank()) {
                if (usuario.getEmail() == null || usuario.getEmail().isBlank()) {
                    throw new WebApplicationException("Email do usuário é obrigatório para buscar no Keycloak", Response.Status.BAD_REQUEST);
                }

                UserRepresentation existingKeycloakUser = keycloakAdminService.obterUsuarioPorEmail(usuario.getEmail());
                if (existingKeycloakUser == null) {
                    throw new jakarta.ws.rs.NotFoundException("Usuário Keycloak não encontrado para promoção");
                }

                kcId = existingKeycloakUser.getId();
                usuario.setKeycloakId(kcId);
            }
            keycloakAdminService.promoverParaAdmin(kcId);
        } catch (jakarta.ws.rs.NotFoundException e) {
            throw new jakarta.ws.rs.NotFoundException("Usuário Keycloak não encontrado durante a promoção");
        } catch (WebApplicationException e) {
            throw e;
        } catch (Exception e) {
            throw new WebApplicationException("Erro ao promover usuário no Keycloak: " + e.getMessage(), Response.Status.INTERNAL_SERVER_ERROR);
        }
    }

    @Override
    @Transactional
    public void demoteFromAdmin(Long id) {
        demoteFromAdmin(String.valueOf(id));
    }

    @Override
    @Transactional
    public void demoteFromAdmin(String identificador) {
        Usuario usuario = localizarUsuarioParaAdmin(identificador);

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        String kcId = usuario.getKeycloakId();
        if (kcId == null) {
            return;
        }

        try {
            int admins = keycloakAdminService.countUsersWithRealmRole("ADMIN");
            if (admins <= 1) {
                throw new WebApplicationException("Não é possível remover o último administrador", Response.Status.BAD_REQUEST);
            }
            keycloakAdminService.removerRoleAdmin(kcId);
        } catch (WebApplicationException e) {
            throw e;
        } catch (Exception e) {
            throw new WebApplicationException("Erro ao remover role do usuário no Keycloak", Response.Status.INTERNAL_SERVER_ERROR);
        }
    }

    private Usuario localizarUsuarioParaAdmin(String identificador) {
        if (identificador == null || identificador.isBlank()) {
            return null;
        }

        try {
            Long id = Long.valueOf(identificador);
            Usuario usuarioPorId = repository.findById(id);
            if (usuarioPorId != null) {
                return usuarioPorId;
            }
        } catch (NumberFormatException ignored) {
            // not a local numeric id, keep trying other identifiers
        }

        Usuario usuario = repository.findByKeycloakId(identificador);
        if (usuario != null) {
            return usuario;
        }

        usuario = repository.findByEmail(identificador);
        if (usuario != null) {
            return usuario;
        }

        UserRepresentation keycloakUser = keycloakAdminService.obterUsuario(identificador);
        if (keycloakUser != null) {
            return localizarOuCriarPorKeycloak(keycloakUser);
        }

        return null;
    }

    private String extrairNomeDoJwt() {
        String nome = (String) jwt.getClaim("nome");
        if (nome != null && !nome.isBlank()) {
            return nome;
        }

        nome = (String) jwt.getClaim("given_name");
        if (nome != null && !nome.isBlank()) {
            return nome;
        }

        nome = (String) jwt.getClaim("name");
        if (nome != null && !nome.isBlank()) {
            return nome;
        }

        return (String) jwt.getClaim("preferred_username");
    }
}
