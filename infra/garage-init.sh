#!/usr/bin/env bash
# Inicializa o Garage local (nó único) para o Gambito Store.
# Idempotente: pode rodar quantas vezes quiser.
#
# Pré-requisito: docker compose up -d garage   (na raiz do repositório)
# Uso:           ./infra/garage-init.sh
set -euo pipefail

BUCKET="${GARAGE_BUCKET:-gambito-imagens}"
KEY_NAME="${GARAGE_KEY_NAME:-gambito-app}"
ZONE="${GARAGE_ZONE:-dc1}"
CAPACITY="${GARAGE_CAPACITY:-10G}"

# Roda a partir da raiz do repo para o compose achar o docker-compose.yml/.env
cd "$(dirname "$0")/.."

# A imagem do Garage não tem shell: chamamos o binário direto.
# RUST_LOG=warn esconde os logs INFO de conexão que poluem a saída.
garage() {
  docker compose exec -T -e RUST_LOG=warn garage /garage "$@"
}

echo "==> Aguardando o Garage responder..."
for i in $(seq 1 30); do
  if garage status >/dev/null 2>&1; then break; fi
  if [ "$i" -eq 30 ]; then
    echo "ERRO: Garage não respondeu. Ele está rodando? (docker compose up -d garage)" >&2
    exit 1
  fi
  sleep 1
done

# 1. Layout do nó
NODE_ID="$(garage node id -q | cut -d@ -f1)"
if garage status | grep -q "NO ROLE ASSIGNED"; then
  echo "==> Atribuindo papel ao nó ${NODE_ID:0:16} (zona $ZONE, capacidade $CAPACITY)"
  garage layout assign -z "$ZONE" -c "$CAPACITY" "$NODE_ID"
fi
if garage layout show | grep -q "garage layout apply"; then
  CURRENT="$(garage layout show | sed -n 's/^Current cluster layout version: \([0-9]\+\).*/\1/p')"
  echo "==> Aplicando layout versão $((CURRENT + 1))"
  garage layout apply --version "$((CURRENT + 1))"
else
  echo "==> Layout já aplicado."
fi

# 2. Bucket
if garage bucket info "$BUCKET" >/dev/null 2>&1; then
  echo "==> Bucket '$BUCKET' já existe."
else
  echo "==> Criando bucket '$BUCKET'"
  garage bucket create "$BUCKET" >/dev/null
fi

# 3. Chave da aplicação
if garage key info "$KEY_NAME" >/dev/null 2>&1; then
  echo "==> Chave '$KEY_NAME' já existe."
else
  echo "==> Criando chave '$KEY_NAME'"
  garage key create "$KEY_NAME" >/dev/null   # não imprime o secret aqui
fi

# 4. Permissão de leitura e escrita (allow é idempotente)
echo "==> Concedendo leitura/escrita em '$BUCKET' para '$KEY_NAME'"
garage bucket allow --read --write "$BUCKET" --key "$KEY_NAME" >/dev/null

ACCESS_KEY_ID="$(garage key info --key-id "$KEY_NAME" | tr -d '[:space:]')"

cat <<EOF

Pronto! Garage configurado.
  Endpoint S3 : http://localhost:3900  (região: garage, path-style)
  Bucket      : $BUCKET
  Access Key  : $ACCESS_KEY_ID

Agora preencha o seu .env (ele NÃO é versionado):
  S3_ACCESS_KEY=$ACCESS_KEY_ID
  S3_SECRET_KEY=<secret>

Para ver o secret (só no seu terminal, não cole em arquivo versionado):
  docker compose exec -T garage /garage key info --secret-key $KEY_NAME
EOF
