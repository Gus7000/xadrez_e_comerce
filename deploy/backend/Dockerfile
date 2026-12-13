# syntax=docker/dockerfile:1.7
# Backend Quarkus: build com JDK 25 + Maven, runtime só com JRE 25, usuário não-root.
# Contexto de build: backend/ (ver Dockerfile.dockerignore ao lado deste arquivo).
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /src
ENV MAVEN_OPTS="-Xmx768m"
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -ntp dependency:resolve || true
COPY src src
# Testes rodam fora do container (./mvnw test); aqui só empacota (perfil prod).
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -ntp package -Dmaven.test.skip=true

FROM eclipse-temurin:25-jre
RUN groupadd --system --gid 10001 gambito \
 && useradd --system --uid 10001 --gid gambito --home-dir /app --shell /usr/sbin/nologin gambito
WORKDIR /app
COPY --from=build --chown=gambito:gambito /src/target/quarkus-app/ /app/
# Lê os Docker Secrets (/run/secrets, somente leitura) para as variáveis que o
# application.properties (%prod) usa e inicia a JVM.
COPY --chmod=0755 <<'SH' /app/entrypoint.sh
#!/bin/bash
set -euo pipefail
ler_segredo() { if [[ -f "/run/secrets/$2" ]]; then export "$1=$(cat "/run/secrets/$2")"; fi; }
ler_segredo DB_PASSWORD db_password
ler_segredo KEYCLOAK_API_SECRET kc_backend_api_secret
ler_segredo S3_SECRET_KEY s3_secret_key
ler_segredo RABBITMQ_PASSWORD rabbitmq_password
ler_segredo SMTP_PASSWORD smtp_password
ler_segredo MP_ACCESS_TOKEN mp_access_token
ler_segredo MP_WEBHOOK_SECRET mp_webhook_secret
# --enable-native-access: a lib WebP (webp-imageio) usa JNI.
exec java ${JAVA_OPTS:-} --enable-native-access=ALL-UNNAMED \
  -Djava.util.logging.manager=org.jboss.logmanager.LogManager \
  -jar /app/quarkus-run.jar
SH
USER gambito
EXPOSE 8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=60 -XX:+ExitOnOutOfMemoryError"
ENTRYPOINT ["/app/entrypoint.sh"]
