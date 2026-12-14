#!/usr/bin/env bash
# =============================================================================
# Prepara a stack de produção do Gambito Store (VPS local / VM Debian no Proxmox).
# Idempotente: pode rodar quantas vezes quiser.
#
#   1. Confere Docker, Docker Compose (com secrets "environment:") e OpenSSL.
#   2. Gera deploy/.env com senhas fortes aleatórias, SÓ se ele ainda não existir
#      (um .env existente nunca é sobrescrito; só é conferido).
#   3. Sobe o Garage e cria layout, bucket e chave da aplicação.
#
# Uso (na raiz do repositório ou em deploy/):
#   ./deploy/scripts/setup-vps.sh
# Valores iniciais diferentes do padrão podem vir do ambiente NA PRIMEIRA execução,
# por exemplo PUBLIC_URL=http://localhost:8000 HTTP_PORT=8000 ./deploy/scripts/setup-vps.sh
# Nenhum segredo é impresso.
# =============================================================================
set -euo pipefail

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DEPLOY_DIR"
ENV_FILE="$DEPLOY_DIR/.env"
GARAGE_KEY_NAME="gambito-app"

erro() { echo "ERRO: $*" >&2; exit 1; }

# --- 1. Pré-requisitos -------------------------------------------------------
echo "==> Conferindo pré-requisitos"
command -v docker >/dev/null || erro "Docker não encontrado."
docker info >/dev/null 2>&1 || erro "O daemon do Docker não responde (Docker Desktop está aberto?)."
docker compose version >/dev/null 2>&1 || erro "Docker Compose v2 não encontrado (docker compose)."
command -v openssl >/dev/null || erro "OpenSSL não encontrado."
echo "    $(docker --version)"
echo "    $(docker compose version)"
echo "    $(openssl version)"

# --- 2. .env -----------------------------------------------------------------
senha() { openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | head -c "${1:-32}"; }
hex() { openssl rand -hex "$1"; }
# Senha que um humano digita (admin inicial): atende a política do realm
# (8+ caracteres, maiúscula, minúscula, dígito e caractere especial).
senha_humana() { printf '%s-%s#%s' "$(senha 8)" "$(openssl rand -hex 3)" "$(senha 6)Aa9"; }

# Valor do ambiente (se informado na 1ª execução) ou o padrão.
valor() { local nome="$1" padrao="$2"; printf '%s' "${!nome:-$padrao}"; }

linha() {
  local nome="$1" v="$2"
  [[ "$v" != *"'"* ]] || erro "o valor de $nome não pode conter aspas simples."
  printf "%s='%s'\n" "$nome" "$v"
}

# clientId do IdP google no backend/realm-export.json (vazio se não houver jq ou export).
google_client_id_do_export() {
  local export_json="$DEPLOY_DIR/../backend/realm-export.json"
  if command -v jq >/dev/null && [[ -f "$export_json" ]]; then
    jq -r '.identityProviders[]? | select(.alias=="google") | .config.clientId // empty' "$export_json"
  fi
}

if [[ -f "$ENV_FILE" ]]; then
  echo "==> $ENV_FILE já existe: mantido sem alterações."
else
  echo "==> Gerando $ENV_FILE com senhas aleatórias (chmod 600)"
  umask 077
  {
    echo "# Gerado por deploy/scripts/setup-vps.sh em $(date -Iseconds). NÃO versionar."
    echo "# Referência dos campos: deploy/.env.example"
    linha COMPOSE_FILE "docker-compose.prod.yml"
    linha PUBLIC_URL "$(valor PUBLIC_URL http://localhost)"
    linha HTTP_PORT "$(valor HTTP_PORT 80)"
    linha HTTP_BIND "$(valor HTTP_BIND 127.0.0.1)"
    # VPS local de apresentação: catálogo de demonstração ligado.
    linha APP_SEED_DEMO "$(valor APP_SEED_DEMO true)"
    linha POSTGRES_SUPERUSER_PASSWORD "$(senha 32)"
    linha DB_NAME "$(valor DB_NAME gambito)"
    linha DB_USER "$(valor DB_USER gambito)"
    linha DB_PASSWORD "$(senha 32)"
    linha KC_DB_NAME "$(valor KC_DB_NAME keycloak)"
    linha KC_DB_USER "$(valor KC_DB_USER keycloak)"
    linha KC_DB_PASSWORD "$(senha 32)"
    linha KC_ADMIN_USER "$(valor KC_ADMIN_USER admin)"
    linha KC_ADMIN_PASSWORD "$(senha 24)"
    linha KC_BACKEND_API_SECRET "$(senha 40)"
    linha ADMIN_USERNAME "$(valor ADMIN_USERNAME admin.loja)"
    linha ADMIN_EMAIL "$(valor ADMIN_EMAIL admin@gambito.local)"
    linha ADMIN_INITIAL_PASSWORD "$(senha_humana)"
    linha GARAGE_RPC_SECRET "$(hex 32)"
    linha GARAGE_ADMIN_TOKEN "$(senha 40)"
    linha S3_ACCESS_KEY "GK$(hex 12)"
    linha S3_SECRET_KEY "$(hex 32)"
    linha S3_BUCKET "$(valor S3_BUCKET gambito-imagens)"
    linha RABBITMQ_USER "$(valor RABBITMQ_USER gambito)"
    linha RABBITMQ_PASSWORD "$(valor RABBITMQ_PASSWORD "$(senha 32)")"
    linha SMTP_HOST "$(valor SMTP_HOST mailhog)"
    linha SMTP_PORT "$(valor SMTP_PORT 1025)"
    linha SMTP_START_TLS "$(valor SMTP_START_TLS DISABLED)"
    linha SMTP_USERNAME "$(valor SMTP_USERNAME '')"
    linha SMTP_PASSWORD "$(valor SMTP_PASSWORD '')"
    linha SMTP_FROM "$(valor SMTP_FROM 'Gambito Store <no-reply@gambito.local>')"
    # Google: o clientId vem do export do realm; o secret só se informado (vazio = IdP desligado).
    linha GOOGLE_CLIENT_ID "$(valor GOOGLE_CLIENT_ID "$(google_client_id_do_export)")"
    linha GOOGLE_CLIENT_SECRET "$(valor GOOGLE_CLIENT_SECRET '')"
    # Pix (Mercado Pago): nunca gerado aqui; vazio = Pix simulado.
    linha PIX_GATEWAY "$(valor PIX_GATEWAY simulado)"
    linha PIX_VALOR_DEMO "$(valor PIX_VALOR_DEMO '')"
    linha MP_ACCESS_TOKEN "$(valor MP_ACCESS_TOKEN '')"
    linha MP_WEBHOOK_SECRET "$(valor MP_WEBHOOK_SECRET '')"
  } > "$ENV_FILE"
  chmod 600 "$ENV_FILE"
fi

# Lê uma chave do .env sem executá-lo (valores podem ter espaços e "<>").
ler_env() {
  local v
  v="$(sed -n "s/^$1=//p" "$ENV_FILE" | tail -n1)"
  v="${v#\'}"; v="${v%\'}"; v="${v#\"}"; v="${v%\"}"
  printf '%s' "$v"
}

echo "==> Conferindo as chaves obrigatórias do .env"
faltando=()
for chave in PUBLIC_URL POSTGRES_SUPERUSER_PASSWORD DB_PASSWORD KC_DB_PASSWORD KC_ADMIN_PASSWORD \
  KC_BACKEND_API_SECRET ADMIN_USERNAME ADMIN_EMAIL ADMIN_INITIAL_PASSWORD GARAGE_RPC_SECRET \
  GARAGE_ADMIN_TOKEN S3_ACCESS_KEY S3_SECRET_KEY RABBITMQ_PASSWORD SMTP_HOST SMTP_PORT SMTP_FROM; do
  [[ -n "$(ler_env "$chave")" ]] || faltando+=("$chave")
done
(( ${#faltando[@]} == 0 )) || erro "chaves vazias ou ausentes no .env: ${faltando[*]}"
[[ "$(stat -c %a "$ENV_FILE")" == "600" ]] || { chmod 600 "$ENV_FILE"; echo "    permissão do .env ajustada para 600"; }
PUBLIC_URL="$(ler_env PUBLIC_URL)"
[[ "$PUBLIC_URL" =~ ^https?://[^/]+$ ]] || erro "PUBLIC_URL deve ser esquema://host[:porta], sem barra no final."
echo "    ok (PUBLIC_URL=$PUBLIC_URL, HTTP_PORT=$(ler_env HTTP_PORT), APP_SEED_DEMO=$(ler_env APP_SEED_DEMO))"

# Pix (Mercado Pago): só avisa; não gera nem altera o .env. Nunca mostra os valores.
echo "==> Conferindo o Pix (Mercado Pago)"
for chave in MP_ACCESS_TOKEN MP_WEBHOOK_SECRET; do
  if ! grep -q "^$chave=" "$ENV_FILE"; then
    echo "    AVISO: $chave não existe no .env; o compose não sobe sem ela. Acrescente a linha $chave='' (vazia = Pix simulado)."
  fi
done
PIX_GATEWAY_ENV="$(ler_env PIX_GATEWAY)"
if [[ "${PIX_GATEWAY_ENV:-simulado}" == "mercadopago" ]]; then
  [[ -n "$(ler_env MP_ACCESS_TOKEN)" ]] || echo "    AVISO: PIX_GATEWAY=mercadopago com MP_ACCESS_TOKEN vazio: o backend vai recusar subir."
  [[ -n "$(ler_env MP_WEBHOOK_SECRET)" ]] || echo "    AVISO: MP_WEBHOOK_SECRET vazio: webhooks recusados (401); só a reconciliação a cada 2 min atualiza o Pix."
  [[ "$PUBLIC_URL" == https://* ]] || echo "    AVISO: PUBLIC_URL não é https: o Pix não envia notification_url (sem webhook)."
  PIX_VALOR_DEMO_ENV="$(ler_env PIX_VALOR_DEMO)"
  if [[ -n "$PIX_VALOR_DEMO_ENV" ]]; then
    echo "    Pix: Mercado Pago (valor de demonstração: $PIX_VALOR_DEMO_ENV)"
  else
    echo "    Pix: Mercado Pago (cobra o total do pedido)"
  fi
else
  echo "    Pix: simulado"
fi

mkdir -p "$DEPLOY_DIR/backups"
chmod 700 "$DEPLOY_DIR/backups"

# --- 3. Garage ---------------------------------------------------------------
echo "==> Subindo o Garage"
docker compose up -d garage >/dev/null
garage() { docker compose exec -T -e RUST_LOG=warn garage /garage "$@"; }
for i in $(seq 1 40); do
  if garage status >/dev/null 2>&1; then break; fi
  (( i < 40 )) || erro "o Garage não respondeu (docker compose logs garage)."
  sleep 1
done

NODE_ID="$(garage node id -q | cut -d@ -f1)"
if garage layout show | grep -q "No nodes currently have a role"; then
  echo "    layout: nó ${NODE_ID:0:16} na zona dc1 com 5G"
  garage layout assign -z dc1 -c 5G "$NODE_ID" >/dev/null
fi
if garage layout show | grep -q "garage layout apply"; then
  VERSAO="$(garage layout show | sed -n 's/^Current cluster layout version: \([0-9]\+\).*/\1/p')"
  garage layout apply --version "$((VERSAO + 1))" >/dev/null
  echo "    layout aplicado (versão $((VERSAO + 1)))"
else
  echo "    layout já aplicado"
fi

BUCKET="$(ler_env S3_BUCKET)"; BUCKET="${BUCKET:-gambito-imagens}"
if garage bucket info "$BUCKET" >/dev/null 2>&1; then
  echo "    bucket '$BUCKET' já existe"
else
  garage bucket create "$BUCKET" >/dev/null
  echo "    bucket '$BUCKET' criado"
fi

ACCESS_KEY="$(ler_env S3_ACCESS_KEY)"
if garage key info "$ACCESS_KEY" >/dev/null 2>&1; then
  echo "    chave da aplicação já importada"
else
  # O secret vai só como argumento do CLI do Garage; a saída é descartada.
  garage key import --yes -n "$GARAGE_KEY_NAME" "$ACCESS_KEY" "$(ler_env S3_SECRET_KEY)" >/dev/null
  echo "    chave da aplicação importada (${ACCESS_KEY:0:6}…)"
fi
garage bucket allow --read --write "$BUCKET" --key "$ACCESS_KEY" >/dev/null
echo "    permissão de leitura/escrita no bucket ok"

cat <<EOF

Pronto. Próximos passos (em $DEPLOY_DIR):
  docker compose build backend && docker compose build keycloak && docker compose build nginx
  docker compose up -d
  docker compose ps
Credenciais iniciais: só no $ENV_FILE (ADMIN_USERNAME / ADMIN_INITIAL_PASSWORD).
Guia completo: docs/DEPLOY_VPS_LOCAL.md
EOF
