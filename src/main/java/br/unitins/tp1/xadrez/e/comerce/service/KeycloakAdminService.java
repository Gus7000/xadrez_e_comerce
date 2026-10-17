package br.unitins.tp1.xadrez.e.comerce.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.UsersResource;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;

@ApplicationScoped
public class KeycloakAdminService {

    private static final String ADMIN_ROLE_NAME = "ADMIN";

    @Inject
    Keycloak keycloak;

    @ConfigProperty(name = "quarkus.keycloak.admin-client.realm")
    String realm;

    public void deletarUsuario(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return;
        }

        try (Response response = keycloak.realm(realm).users().delete(keycloakUserId)) {
            if (response.getStatus() != Response.Status.NO_CONTENT.getStatusCode()) {
                throw new WebApplicationException(
                        "Não foi possível remover usuário no Keycloak",
                        response.getStatus());
            }
        }
    }

    public void promoverParaAdmin(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return;
        }

        RoleRepresentation adminRole = keycloak.realm(realm).roles().get(ADMIN_ROLE_NAME).toRepresentation();
        keycloak.realm(realm).users().get(keycloakUserId).roles().realmLevel().add(List.of(adminRole));
    }

    public void removerRoleAdmin(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return;
        }

        RoleRepresentation adminRole = keycloak.realm(realm).roles().get(ADMIN_ROLE_NAME).toRepresentation();
        keycloak.realm(realm).users().get(keycloakUserId).roles().realmLevel().remove(List.of(adminRole));
    }

    public UserRepresentation obterUsuario(String keycloakUserId) {
        if (keycloakUserId == null || keycloakUserId.isBlank()) {
            return null;
        }

        try {
            return keycloak.realm(realm).users().get(keycloakUserId).toRepresentation();
        } catch (NotFoundException e) {
            return null;
        }
    }

    public UserRepresentation obterUsuarioPorEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }

        List<UserRepresentation> users = keycloak.realm(realm).users().searchByEmail(email, true);
        if (users == null || users.isEmpty()) {
            users = keycloak.realm(realm).users().search(null, null, null, email, 0, 1);
        }

        if (users == null || users.isEmpty()) {
            return null;
        }

        return users.stream()
                .filter(user -> user.getEmail() != null && user.getEmail().equalsIgnoreCase(email))
                .findFirst()
                .orElse(users.get(0));
    }

    // Paginação feita pelo próprio Keycloak; "q" busca em username, e-mail, nome e sobrenome
    public List<UserRepresentation> listarUsuarios(int first, int max, String q) {
        UsersResource users = keycloak.realm(realm).users();
        return q == null || q.isBlank() ? users.list(first, max) : users.search(q.trim(), first, max);
    }

    public long contarUsuarios(String q) {
        UsersResource users = keycloak.realm(realm).users();
        return q == null || q.isBlank() ? users.count() : users.count(q.trim());
    }

    public void atualizarNomeUsuario(String keycloakUserId, String nome) {
        if (keycloakUserId == null || keycloakUserId.isBlank() || nome == null || nome.isBlank()) {
            return;
        }

        UserRepresentation existingUser = keycloak.realm(realm).users().get(keycloakUserId).toRepresentation();
        if (existingUser == null) {
            return;
        }

        Map<String, List<String>> attributes = existingUser.getAttributes();
        if (attributes == null) {
            attributes = new HashMap<>();
        }
        attributes.put("nome", List.of(nome));
        existingUser.setAttributes(attributes);

        keycloak.realm(realm).users().get(keycloakUserId).update(existingUser);
    }

    public int countUsersWithRealmRole(String roleName) {
        var roleResource = keycloak.realm(realm).roles().get(roleName);
        List<UserRepresentation> users = roleResource.getUserMembers();
        return users != null ? users.size() : 0;
    }

    public boolean possuiRoleRealm(String keycloakUserId, String roleName) {
        if (keycloakUserId == null || keycloakUserId.isBlank() || roleName == null || roleName.isBlank()) {
            return false;
        }

        return keycloak.realm(realm).users().get(keycloakUserId).roles().realmLevel().listEffective().stream()
                .anyMatch(role -> roleName.equals(role.getName()));
    }
}
