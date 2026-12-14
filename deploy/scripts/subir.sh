#!/usr/bin/env bash
# Sobe a loja de produção do PC (projeto gambito-prod) a partir do PC recém-ligado:
#   1. garante o Docker Desktop rodando (systemctl --user start docker-desktop);
#   2. docker compose up -d (sem build: as imagens já precisam existir);
#   3. espera todos os serviços ficarem healthy (one-shot: terminado com código 0);
#   4. tailscale funnel --bg 80 e mostra a URL pública.
# Nunca imprime o .env nem segredos. Uso: deploy/scripts/subir.sh [timeout_em_segundos]
set -euo pipefail

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TIMEOUT="${1:-600}"
erro() { echo "ERRO: $*" >&2; exit 1; }

[[ -f "$DEPLOY_DIR/.env" ]] || erro "deploy/.env não existe; rode deploy/scripts/setup-vps.sh primeiro."
for chave in MP_ACCESS_TOKEN MP_WEBHOOK_SECRET; do
  grep -q "^$chave=" "$DEPLOY_DIR/.env" \
    || erro "a chave $chave não existe no .env (o compose não sobe sem ela). Acrescente $chave='' (vazia = Pix simulado)."
done

# --- 1. Docker Desktop ---------------------------------------------------------
if ! docker info >/dev/null 2>&1; then
  echo "==> Iniciando o Docker Desktop"
  systemctl --user start docker-desktop || erro "não consegui iniciar o docker-desktop (systemctl --user)."
  for ((i = 0; i < 120; i += 2)); do
    docker info >/dev/null 2>&1 && break
    sleep 2
  done
  docker info >/dev/null 2>&1 || erro "o Docker não respondeu em 120 s (docker info)."
fi
echo "==> Docker pronto"

# --- 2. Stack --------------------------------------------------------------------
cd "$DEPLOY_DIR"
echo "==> docker compose up -d"
docker compose up -d

# --- 3. Espera os serviços ---------------------------------------------------------
# Serviço com healthcheck: precisa ficar healthy. Sem healthcheck: running. One-shot
# (keycloak-bootstrap): exited com código 0.
echo "==> Esperando os serviços ficarem prontos (até ${TIMEOUT}s)"
inicio=$SECONDS
while true; do
  pendentes=()
  falhou=""
  while read -r servico estado saude codigo; do
    [[ -z "$servico" ]] && continue
    case "$estado" in
      running)
        if [[ -n "$saude" && "$saude" != "-" && "$saude" != "healthy" ]]; then
          [[ "$saude" == "unhealthy" ]] && falhou="$servico (unhealthy)"
          pendentes+=("$servico:$saude")
        fi ;;
      exited)
        [[ "$codigo" == "0" ]] || falhou="$servico (terminou com código $codigo)" ;;
      *)
        pendentes+=("$servico:$estado") ;;
    esac
  done < <(docker compose ps -a --format '{{.Service}} {{.State}} {{if .Health}}{{.Health}}{{else}}-{{end}} {{.ExitCode}}')

  if [[ -n "$falhou" ]]; then
    erro "o serviço $falhou. Veja: docker compose logs --tail 100 ${falhou%% *}"
  fi
  (( ${#pendentes[@]} == 0 )) && break
  if (( SECONDS - inicio >= TIMEOUT )); then
    erro "tempo esgotado; ainda não prontos: ${pendentes[*]}. Veja: docker compose logs --tail 100 <serviço>"
  fi
  sleep 5
done
echo "    todos prontos em $((SECONDS - inicio))s"

# --- 4. Tailscale Funnel ------------------------------------------------------------
echo "==> Publicando com o Tailscale Funnel (pode pedir a senha do sudo)"
sudo tailscale funnel --bg 80 >/dev/null
if command -v jq >/dev/null 2>&1; then
  URL="$(tailscale status --json 2>/dev/null | jq -r '.Self.DNSName // empty')"
else
  URL="$(tailscale status --json 2>/dev/null | sed -n 's/.*"DNSName": *"\([^"]*\)".*/\1/p' | head -n1)"
fi
URL="${URL%.}"
PUBLIC_URL="$(sed -n "s/^PUBLIC_URL=//p" .env | tail -n1 | tr -d "'\"")"
echo
echo "Loja no ar: ${URL:+https://$URL}"
if [[ -n "$URL" && "$PUBLIC_URL" != "https://$URL" ]]; then
  echo "AVISO: PUBLIC_URL do .env ($PUBLIC_URL) não é https://$URL; o login só funciona pelo PUBLIC_URL."
fi
