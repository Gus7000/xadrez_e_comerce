package br.unitins.tp1.xadrez.e.comerce.repository;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.validation.CpfValidator;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class UsuarioRepository implements PanacheRepository<Usuario> {

    public Usuario findByEmail(String email) {
        return find("email", email).firstResult();
    }

    public Usuario findByKeycloakId(String keycloakId) {
        return find("keycloakId", keycloakId).firstResult();
    }

    /**
     * CPF (11 dígitos) já usado por outra conta. Também compara com o formato pontuado,
     * porque cadastros antigos gravaram o CPF como foi digitado.
     */
    public boolean existeCpfEmOutraConta(String cpfDigitos, Long usuarioId) {
        List<String> formas = List.of(cpfDigitos, CpfValidator.formatar(cpfDigitos));
        return usuarioId == null
                ? count("cpf in ?1", formas) > 0
                : count("cpf in ?1 and id <> ?2", formas, usuarioId) > 0;
    }
}
