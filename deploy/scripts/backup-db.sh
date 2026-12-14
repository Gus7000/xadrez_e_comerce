#!/usr/bin/env bash
# =============================================================================
# Backup dos dois bancos (loja e Keycloak) em deploy/backups/<banco>-AAAAMMDD-HHMMSS.sql.gz
# Uso:  ./deploy/scripts/backup-db.sh             # só os bancos (stack no ar, sem parada)
#       ./deploy/scripts/backup-db.sh --garage    # + tar.gz dos volumes do Garage (fotos);
#                                                 #   para o Garage e o backend por alguns segundos
# Restore: docs/DEPLOY_VPS_LOCAL.md, seção "Backup e restore".
# deploy/backups/ é ignorado pelo Git.
# =============================================================================
set -euo pipefail
DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DEPLOY_DIR"
[[ -f .env ]] || { echo "ERRO: deploy/.env não existe (rode setup-vps.sh)." >&2; exit 1; }

ler_env() { local v; v="$(sed -n "s/^$1=//p" .env | tail -n1)"; v="${v#\'}"; v="${v%\'}"; printf '%s' "${v:-$2}"; }
DB_NAME="$(ler_env DB_NAME gambito)"
KC_DB_NAME="$(ler_env KC_DB_NAME keycloak)"
DATA="$(date +%Y%m%d-%H%M%S)"
DESTINO="$DEPLOY_DIR/backups"
mkdir -p "$DESTINO"; chmod 700 "$DESTINO"
umask 077

for banco in "$DB_NAME" "$KC_DB_NAME"; do
  arquivo="$DESTINO/$banco-$DATA.sql.gz"
  # --clean --if-exists: o restore recria os objetos num banco já existente.
  docker compose exec -T postgres pg_dump -U postgres -d "$banco" --clean --if-exists | gzip -9 > "$arquivo"
  gzip -t "$arquivo"
  echo "ok  $arquivo ($(du -h "$arquivo" | cut -f1))"
done

if [[ "${1:-}" == "--garage" ]]; then
  PROJETO="gambito-prod"
  arquivo="$DESTINO/garage-$DATA.tar.gz"
  echo "==> Parando backend e Garage para uma cópia consistente das fotos"
  docker compose stop backend garage >/dev/null
  trap 'docker compose start garage backend >/dev/null' EXIT
  docker run --rm \
    -v "${PROJETO}_garage-meta:/garage/meta:ro" -v "${PROJETO}_garage-data:/garage/data:ro" \
    -v "$DESTINO:/backup" alpine:3 tar czf "/backup/$(basename "$arquivo")" -C / garage
  chmod 600 "$arquivo"
  echo "ok  $arquivo ($(du -h "$arquivo" | cut -f1))"
fi
