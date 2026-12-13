#!/bin/bash
# keycloak-bootstrap (one-shot): reconcilia o realm com o .env a cada "docker compose up".
# Idempotente. Necessário porque o --import-realm IGNORA um realm que já existe: sem isto,
# trocar o PUBLIC_URL ou o secret no .env não chegaria ao Keycloak.
#  - frontend-app: rootUrl, redirect URIs, post-logout e web origins a partir do PUBLIC_URL
#  - backend-api: client secret = KC_BACKEND_API_SECRET (nunca os asteriscos do export) e
#    service account com realm-management/realm-admin (a importação não aplica esse mapeamento)
#  - IdP google: clientId/secret do .env; desligado se GOOGLE_CLIENT_SECRET estiver vazio
#  - temas do realm: loginTheme e emailTheme = gambito-login (e-mails do Keycloak com o
#    layout da loja; o realm de um volume antigo pode ter sido importado sem eles)
#  - SMTP do realm = mesmo SMTP/remetente do backend (redefinição de senha)
#  - administrador inicial da loja: criado SÓ se não existir, com senha temporária
#    (UPDATE_PASSWORD) e role ADMIN; o TOTP é exigido pelo fluxo "Gambito Browser".
# Nenhum segredo é impresso: eles vão para o kcadm por stdin (JSON), não pela linha de comando.
set -euo pipefail
source /opt/keycloak/bin/gambito-comum.sh

ler_segredo KEYCLOAK_ADMIN_PASSWORD kc_admin_password
ler_segredo KC_BACKEND_API_SECRET kc_backend_api_secret
ler_segredo SMTP_PASSWORD smtp_password
ler_segredo ADMIN_INITIAL_PASSWORD admin_initial_password
ler_segredo GOOGLE_CLIENT_SECRET google_client_secret
derivar_smtp

REALM=xadrez-e-comerce
SERVER="${KEYCLOAK_INTERNAL_URL:-http://keycloak:8080/auth}"
PUBLIC_URL="${PUBLIC_URL%/}"
export KC_CLI_CONFIG=/tmp/kcadm.config
kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$KC_CLI_CONFIG"; }

# JSON seguro para strings (sem jq na imagem): escapa \ e ".
js() { local s="${1//\\/\\\\}"; s="${s//\"/\\\"}"; printf '"%s"' "$s"; }

echo "==> Autenticando no Keycloak ($SERVER) como ${KEYCLOAK_ADMIN:-admin}"
# O kcadm só aceita a senha por argumento ou prompt; fica restrita a este container efêmero.
kcadm config credentials --server "$SERVER" --realm master \
  --user "${KEYCLOAK_ADMIN:-admin}" --password "$KEYCLOAK_ADMIN_PASSWORD" >/dev/null

id_client() { kcadm get clients -r "$REALM" -q "clientId=$1" --fields id --format csv --noquotes | head -n1; }

echo "==> Realm: sslRequired=external, temas gambito-login (login e e-mail) e SMTP ($SMTP_HOST:$SMTP_PORT, starttls=$KC_SMTP_STARTTLS, auth=$KC_SMTP_AUTH)"
kcadm update "realms/$REALM" -f - <<EOF
{
  "sslRequired": "external",
  "loginTheme": "gambito-login",
  "emailTheme": "gambito-login",
  "smtpServer": {
    "host": $(js "$SMTP_HOST"), "port": $(js "$SMTP_PORT"),
    "from": $(js "$KC_SMTP_FROM"), "fromDisplayName": $(js "$KC_SMTP_FROM_NAME"),
    "starttls": $(js "$KC_SMTP_STARTTLS"), "ssl": "false",
    "auth": $(js "$KC_SMTP_AUTH"), "user": $(js "$SMTP_USERNAME"), "password": $(js "$SMTP_PASSWORD")
  }
}
EOF

FRONT_ID="$(id_client frontend-app)"
[[ -n "$FRONT_ID" ]] || { echo "ERRO: client frontend-app não existe no realm" >&2; exit 1; }
echo "==> frontend-app: URLs de ${PUBLIC_URL}"
kcadm update "clients/$FRONT_ID" -r "$REALM" \
  -s "rootUrl=$PUBLIC_URL" -s "baseUrl=$PUBLIC_URL/" -s "adminUrl=$PUBLIC_URL" \
  -s "redirectUris=[\"$PUBLIC_URL/*\"]" -s "webOrigins=[\"$PUBLIC_URL\"]" \
  -s publicClient=true -s standardFlowEnabled=true \
  -s "attributes.\"post.logout.redirect.uris\"=$PUBLIC_URL/*" \
  -s 'attributes."pkce.code.challenge.method"=S256'

BACK_ID="$(id_client backend-api)"
[[ -n "$BACK_ID" ]] || { echo "ERRO: client backend-api não existe no realm" >&2; exit 1; }
echo "==> backend-api: client secret vindo do .env"
kcadm update "clients/$BACK_ID" -r "$REALM" -f - <<EOF
{ "secret": $(js "$KC_BACKEND_API_SECRET") }
EOF

# O export traz o service account com realm-management/realm-admin, mas a importação de um
# realm novo não aplica esse mapeamento: sem ele a API admin responde 403 ao backend
# (PUT /me/perfil -> 502, gestão de usuários do painel). add-roles é idempotente.
echo "==> backend-api: service account com realm-management/realm-admin (como no export)"
# (--uusername não acha service accounts: usa o id do usuário do client)
SA_ID="$(kcadm get "clients/$BACK_ID/service-account-user" -r "$REALM" --fields id --format csv --noquotes | head -n1)"
[[ -n "$SA_ID" ]] || { echo "ERRO: backend-api sem service account" >&2; exit 1; }
kcadm add-roles -r "$REALM" --uid "$SA_ID" --cclientid realm-management --rolename realm-admin

# Login com Google: mantém o resto do IdP do export (postBrokerLoginFlowAlias
# "Gambito Post Broker OTP", updateProfileFirstLoginMode, trustEmail). Sem secret, desliga.
if [[ -n "${GOOGLE_CLIENT_SECRET:-}" && -n "${GOOGLE_CLIENT_ID:-}" ]]; then
  echo "==> IdP google: ligado (clientId do .env, secret do .env)"
  # -s faz GET + PUT só dos campos informados; o secret fica restrito a este container efêmero.
  kcadm update identity-provider/instances/google -r "$REALM" \
    -s enabled=true -s "config.clientId=$GOOGLE_CLIENT_ID" -s "config.clientSecret=$GOOGLE_CLIENT_SECRET"
else
  echo "==> IdP google: desligado (GOOGLE_CLIENT_SECRET vazio no .env)"
  kcadm update identity-provider/instances/google -r "$REALM" -s enabled=false
fi

ADMIN_USERNAME="${ADMIN_USERNAME:?defina ADMIN_USERNAME no .env}"
EXISTE="$(kcadm get users -r "$REALM" -q "username=$ADMIN_USERNAME" -q exact=true --fields id --format csv --noquotes | head -n1)"
if [[ -z "$EXISTE" ]]; then
  echo "==> Criando o administrador inicial '$ADMIN_USERNAME' (senha temporária do .env)"
  kcadm create users -r "$REALM" -f - >/dev/null <<EOF
{
  "username": $(js "$ADMIN_USERNAME"),
  "email": $(js "${ADMIN_EMAIL:?defina ADMIN_EMAIL no .env}"),
  "firstName": "Administrador", "lastName": "Gambito",
  "enabled": true, "emailVerified": true,
  "requiredActions": ["UPDATE_PASSWORD"],
  "credentials": [ { "type": "password", "value": $(js "$ADMIN_INITIAL_PASSWORD"), "temporary": true } ]
}
EOF
else
  echo "==> Administrador '$ADMIN_USERNAME' já existe (senha e TOTP não são alterados)."
fi
kcadm add-roles -r "$REALM" --uusername "$ADMIN_USERNAME" --rolename ADMIN

echo "==> Bootstrap do Keycloak concluído."
