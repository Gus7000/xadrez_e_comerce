#!/bin/bash
# Roda UMA vez, na criação do volume (docker-entrypoint-initdb.d).
# Cria um banco e um usuário para a loja e outro banco e outro usuário para o Keycloak.
# As senhas vêm dos Docker Secrets; o superusuário "postgres" não é usado pelas aplicações.
set -euo pipefail
senha_loja="$(cat /run/secrets/db_password)"
senha_kc="$(cat /run/secrets/kc_db_password)"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  -v loja_user="$DB_USER" -v loja_db="$DB_NAME" -v loja_pw="$senha_loja" \
  -v kc_user="$KC_DB_USER" -v kc_db="$KC_DB_NAME" -v kc_pw="$senha_kc" <<'SQL'
CREATE ROLE :"loja_user" LOGIN PASSWORD :'loja_pw';
CREATE DATABASE :"loja_db" OWNER :"loja_user";
CREATE ROLE :"kc_user" LOGIN PASSWORD :'kc_pw';
CREATE DATABASE :"kc_db" OWNER :"kc_user";
REVOKE ALL ON DATABASE :"loja_db" FROM PUBLIC;
REVOKE ALL ON DATABASE :"kc_db" FROM PUBLIC;
SQL
echo "10-bancos: bancos '$DB_NAME' e '$KC_DB_NAME' criados."
