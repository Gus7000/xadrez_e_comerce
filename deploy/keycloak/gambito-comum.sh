# Funções compartilhadas pelo entrypoint e pelo bootstrap do Keycloak (sourced, não executar).

# ler_segredo VAR arquivo: exporta VAR com o conteúdo de /run/secrets/arquivo, se existir.
ler_segredo() {
  if [[ -f "/run/secrets/$2" ]]; then
    export "$1=$(cat "/run/secrets/$2")"
  fi
}

# SMTP_FROM pode ser "Nome <email>" ou só "email". O realm guarda os dois separados.
derivar_smtp() {
  local from="${SMTP_FROM:-}"
  if [[ "$from" =~ ^[[:space:]]*(.*[^[:space:]])[[:space:]]*\<([^>]+)\>[[:space:]]*$ ]]; then
    export KC_SMTP_FROM_NAME="${BASH_REMATCH[1]}" KC_SMTP_FROM="${BASH_REMATCH[2]}"
  else
    export KC_SMTP_FROM_NAME="" KC_SMTP_FROM="$from"
  fi
  case "${SMTP_START_TLS:-DISABLED}" in
    REQUIRED|OPTIONAL) export KC_SMTP_STARTTLS=true ;;
    *) export KC_SMTP_STARTTLS=false ;;
  esac
  if [[ -n "${SMTP_USERNAME:-}" ]]; then export KC_SMTP_AUTH=true; else export KC_SMTP_AUTH=false; fi
  export SMTP_USERNAME="${SMTP_USERNAME:-}" SMTP_PASSWORD="${SMTP_PASSWORD:-}"
}
