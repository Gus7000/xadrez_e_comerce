# syntax=docker/dockerfile:1.7
# Keycloak de produção: mesma versão do dev (25.0.2), "buildado" para PostgreSQL, health
# e o caminho /auth (start --optimized sobe mais rápido e com menos memória).
# Contexto de build: raiz do repositório (ver Dockerfile.dockerignore).
FROM quay.io/keycloak/keycloak:25.0.2 AS build
ENV KC_DB=postgres \
    KC_HEALTH_ENABLED=true \
    KC_HTTP_RELATIVE_PATH=/auth
RUN /opt/keycloak/bin/kc.sh build

FROM quay.io/keycloak/keycloak:25.0.2
COPY --from=build /opt/keycloak/ /opt/keycloak/
COPY backend/themes/gambito-login /opt/keycloak/themes/gambito-login
COPY deploy/keycloak/realm-xadrez-e-comerce.json /opt/keycloak/data/import/realm-xadrez-e-comerce.json
COPY --chmod=0755 deploy/keycloak/entrypoint.sh deploy/keycloak/bootstrap.sh /opt/keycloak/bin/
COPY --chmod=0644 deploy/keycloak/gambito-comum.sh /opt/keycloak/bin/gambito-comum.sh
ENTRYPOINT ["/opt/keycloak/bin/entrypoint.sh"]
