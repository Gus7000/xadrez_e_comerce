#!/bin/bash
# Entrypoint do Keycloak de produção (deploy/docker-compose.prod.yml).
# 1. Lê os segredos de /run/secrets (Docker Secrets, somente leitura) para variáveis
#    que o Keycloak e o template do realm (placeholders ${...}) usam.
# 2. Deriva do SMTP_FROM ("Nome <email>") e do SMTP_START_TLS os campos do SMTP do realm.
# 3. Sobe em modo produção (start --optimized; a imagem já foi "buildada") importando o realm
#    se ele ainda não existir (--import-realm ignora realm existente: o keycloak-bootstrap
#    reconcilia depois).
set -euo pipefail
source /opt/keycloak/bin/gambito-comum.sh

ler_segredo KC_DB_PASSWORD kc_db_password
ler_segredo KEYCLOAK_ADMIN_PASSWORD kc_admin_password
ler_segredo KC_BACKEND_API_SECRET kc_backend_api_secret
ler_segredo SMTP_PASSWORD smtp_password
ler_segredo GOOGLE_CLIENT_SECRET google_client_secret
export GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:-}" GOOGLE_CLIENT_SECRET="${GOOGLE_CLIENT_SECRET:-}"
derivar_smtp

exec /opt/keycloak/bin/kc.sh start --optimized --import-realm "$@"
