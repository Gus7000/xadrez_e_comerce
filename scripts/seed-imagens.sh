#!/usr/bin/env bash
# =============================================================================
# Envia as fotos de exemplo do catálogo (scripts/seed-imagens/) para o backend.
#
# QUANDO RODAR: depois de subir o backend. No perfil dev o Quarkus recria o banco
# (drop-and-create + import.sql) a cada reinício, e as imagens somem junto. Então:
#   1. suba o backend (./mvnw quarkus:dev em backend/);
#   2. no SEU terminal, cole um token de ADMIN:  read -rs TOKEN && export TOKEN
#   3. rode:  ./scripts/seed-imagens.sh
# Reiniciou o Quarkus? Rode de novo.
#
# - Usa os endpoints de admin que já existem: POST /admin/{tipo}/{id}/imagens
#   (multipart, campo "arquivo"); o backend converte para WebP de até 1200px.
# - Idempotente: para cada item, conta as fotos que ele já tem (GET .../imagens) e
#   só envia as do manifesto que ainda faltam. Rodar de novo não duplica nada.
# - Respeita o limite de 5 fotos por item.
# - O token nunca é gravado em arquivo nem aparece na linha de comando dos processos.
#
# Variáveis: TOKEN (obrigatória), API_URL (padrão http://localhost:8080).
# Créditos das fotos: docs/CREDITOS-IMAGENS.md
# =============================================================================
set -euo pipefail

API_URL="${API_URL:-http://localhost:8080}"
PASTA="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/seed-imagens"
MANIFESTO="$PASTA/manifesto.tsv"
LIMITE=5

if [[ -z "${TOKEN:-}" ]]; then
  echo "Defina TOKEN no seu terminal (token de um usuário ADMIN): read -rs TOKEN && export TOKEN" >&2
  exit 1
fi
command -v curl >/dev/null || { echo "Precisa do curl." >&2; exit 1; }
command -v jq >/dev/null || { echo "Precisa do jq." >&2; exit 1; }

# Cabeçalho lido de um descritor (não fica visível no ps nem em arquivo).
autorizacao() { printf 'Authorization: Bearer %s' "$TOKEN"; }

if ! curl -fsS -o /dev/null -H @<(autorizacao) "$API_URL/admin/jogo-xadrez/1/imagens"; then
  echo "Não consegui falar com $API_URL como ADMIN. O backend está no ar e o TOKEN é de um admin válido?" >&2
  exit 1
fi

enviadas=0; existentes=0; limite=0; erros=0
declare -A posicao   # quantas fotos do manifesto já vimos por item

while IFS=$'\t' read -r tipo id arquivo; do
  [[ -z "${tipo// }" || "$tipo" == \#* ]] && continue
  chave="$tipo/$id"
  i=${posicao[$chave]:-0}
  posicao[$chave]=$((i + 1))

  if ! lista=$(curl -fsS -H @<(autorizacao) "$API_URL/admin/$tipo/$id/imagens"); then
    echo "  ERRO   $chave: item não encontrado ou sem acesso"; erros=$((erros + 1)); continue
  fi
  tem=$(jq 'length' <<<"$lista")

  if (( i < tem )); then
    echo "  ok     $chave  $arquivo (já enviada)"; existentes=$((existentes + 1)); continue
  fi
  if (( tem >= LIMITE )); then
    echo "  limite $chave  $arquivo (item já tem $LIMITE fotos)"; limite=$((limite + 1)); continue
  fi

  codigo=$(curl -sS -o /dev/null -w '%{http_code}' -H @<(autorizacao) \
    -F "arquivo=@$PASTA/$arquivo;type=image/jpeg" "$API_URL/admin/$tipo/$id/imagens")
  if [[ "$codigo" == 201 ]]; then
    echo "  enviou $chave  $arquivo"; enviadas=$((enviadas + 1))
  else
    echo "  ERRO   $chave  $arquivo (HTTP $codigo)"; erros=$((erros + 1))
  fi
done < "$MANIFESTO"

echo
echo "Resumo: $enviadas enviada(s), $existentes já existiam, $limite pulada(s) pelo limite de $LIMITE, $erros erro(s)."
(( erros == 0 ))
