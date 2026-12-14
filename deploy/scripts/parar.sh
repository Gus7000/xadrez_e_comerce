#!/usr/bin/env bash
# Tira a loja do ar sem apagar nada: desliga o Tailscale Funnel e para os containers
# (docker compose stop; NUNCA down -v, que apagaria os volumes com os dados).
set -euo pipefail

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> Desligando o Tailscale Funnel (pode pedir a senha do sudo)"
sudo tailscale funnel reset || echo "    (Funnel já estava desligado ou o tailscale não respondeu)"

cd "$DEPLOY_DIR"
if docker info >/dev/null 2>&1; then
  echo "==> docker compose stop"
  docker compose stop
else
  echo "    Docker não está rodando: nada a parar."
fi
echo "Pronto. Os dados continuam nos volumes; para voltar: deploy/scripts/subir.sh"
