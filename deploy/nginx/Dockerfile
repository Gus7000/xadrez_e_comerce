# syntax=docker/dockerfile:1.7
# Proxy reverso + SPA: build do Angular (configuração production: /api e /auth relativos)
# e Nginx servindo o resultado. Contexto de build: raiz do repositório.
FROM node:24-alpine AS build
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npx ng build --configuration production

FROM nginx:1.27-alpine
# Só as variáveis PUBLIC_* são substituídas no template (as $variaveis do Nginx ficam).
ENV NGINX_ENVSUBST_FILTER=^PUBLIC_
COPY deploy/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY deploy/nginx/seguranca.conf /etc/nginx/snippets/seguranca.conf
COPY deploy/nginx/proxy.inc.template /etc/nginx/templates/proxy.inc.template
COPY --chmod=0755 deploy/nginx/05-public-url.envsh /docker-entrypoint.d/05-public-url.envsh
COPY --from=build /src/dist/frontend/browser/ /usr/share/nginx/html/
