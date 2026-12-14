# Deploy: "VPS local" com Docker Compose (e depois VM Debian 13 no Proxmox)

Stack de produção do Gambito Store em `deploy/`. É separada do ambiente de desenvolvimento
(`./mvnw quarkus:dev`, `ng serve`, `docker-compose.yml` da raiz), que continua como antes.

```
host 127.0.0.1:${HTTP_PORT} ─► nginx ─┬─ /        SPA Angular (build de produção)
                                      ├─ /api/*   backend Quarkus (prefixo /api removido)
                                      └─ /auth/*  Keycloak 25 (KC_HTTP_RELATIVE_PATH=/auth)
rede "interna" (sem porta no host): backend, keycloak, postgres (bancos gambito e keycloak),
garage (S3, fotos), rabbitmq (fila de e-mails), mailhog (só no profile mail-teste)
one-shot: keycloak-bootstrap (reconcilia o realm com o .env a cada "up")
```

- **Só o Nginx publica porta**, em `127.0.0.1` (o Tailscale encaminha para ela). Para expor na
  rede local, `HTTP_BIND='0.0.0.0'` no `.env`.
- **Toda a configuração fica no `deploy/.env`** (fora do Git, `chmod 600`), gerado pelo
  `deploy/scripts/setup-vps.sh`. Os segredos chegam aos containers como **Docker Secrets**
  (`/run/secrets`, somente leitura). Referência dos campos: `deploy/.env.example`.
- **A URL pública vem inteira do `PUBLIC_URL`**: o `KC_HOSTNAME`, os redirect URIs e web origins do
  client `frontend-app`, o issuer aceito pelo backend, o `redirect_uri` do Google e os
  `X-Forwarded-*` do Nginx derivam dela. O frontend usa caminhos relativos (`/api`, `/auth`).

Todos os comandos abaixo rodam **dentro de `deploy/`**. O `.env` define
`COMPOSE_FILE=docker-compose.prod.yml`, então `docker compose ...` já usa o arquivo de produção.

## 1. Recursos do PC e cuidados

| Serviço | Uso medido (`docker stats --no-stream`, logo após subir) | Limite |
|---|---|---|
| keycloak | 520 MiB | 1 GiB |
| backend | 311 MiB | 768 MiB |
| rabbitmq | 105 MiB | 384 MiB |
| postgres | 61 MiB | 256 MiB |
| garage | 8 MiB | 128 MiB |
| nginx | 8 MiB | 64 MiB |
| **total** | **~1,0 GiB** (cresce com o uso; conte com 1,5 GiB) | 2,6 GiB |

- **Build é o momento crítico.** O build do backend (Maven) e o do Nginx (`ng build`) usam
  cerca de 1 a 1,5 GB cada. Faça **um build por vez** e, se possível, com os serviços que
  não precisam estar no ar parados (`docker compose stop nginx keycloak`).
- **earlyoom do Zorin:** em 11/12 o earlyoom do host matou a VM do Docker Desktop
  (`qemu-system-x86_64: terminating on signal 15 from pid ... (/usr/bin/earlyoom)`) durante um
  build, e toda a stack caiu. Antes de buildar ou apresentar, feche programas pesados
  (navegador com muitas abas, IDEs). Se acontecer: reinicie o Docker Desktop
  (`systemctl --user restart docker-desktop`); os containers voltam sozinhos
  (`restart: unless-stopped`) e os volumes ficam intactos.
- **Pare os containers de desenvolvimento** enquanto a stack de produção roda:
  `docker stop gambito-garage-1 gambito-keycloak-1 gambito-rabbitmq-1 keycloak mailhog`
  (os que existirem). O Postgres de dev do host não interfere (a produção não publica a 5432).

## 2. Primeira subida

```bash
cd deploy
./scripts/setup-vps.sh                # gera .env (só se não existir) e prepara o Garage
docker compose build backend          # um por vez
docker compose build keycloak
docker compose build nginx
docker compose up -d
docker compose ps                     # tudo "healthy"; keycloak-bootstrap "Exited (0)"
```

O `setup-vps.sh` é idempotente: confere Docker, Compose e OpenSSL, gera o `.env` com senhas
aleatórias **somente se ele não existir** (um `.env` existente nunca é alterado, só conferido),
sobe o Garage e cria layout, bucket e a chave da aplicação (importada a partir do `.env`).
Valores iniciais diferentes do padrão podem ser passados no ambiente da primeira execução,
por exemplo `PUBLIC_URL=http://localhost:8000 HTTP_PORT=8000 ./scripts/setup-vps.sh`.

**Porta 80:** no Docker Desktop deste PC a porta 80 publica normalmente (testado). Se em outra
máquina falhar, use `HTTP_PORT='8000'` e `PUBLIC_URL='http://localhost:8000'` no `.env`, sem
sysctl nem sudo.

Na primeira subida o backend aplica as migrations Flyway num banco vazio
(`V1.0.0` esquema inicial, `V1.0.1` estados/cidades, `V1.0.2` outbox, `V1.0.3` avaliações e
`V1.0.3.1` catálogo de demonstração) e o Hibernate só **valida** o esquema. O Keycloak importa o
realm de `deploy/keycloak/realm-xadrez-e-comerce.json`.

## 3. Operação do dia a dia

| Ação | Comando (em `deploy/`) |
|---|---|
| **Ligar tudo com o PC recém-ligado** (Docker Desktop + stack + Funnel) | `./scripts/subir.sh` |
| **Tirar do ar sem perder dados** (Funnel off + `compose stop`) | `./scripts/parar.sh` |
| Subir / aplicar mudanças do `.env` | `docker compose up -d` |
| Status | `docker compose ps` |
| Logs | `docker compose logs -f backend` (ou `keycloak`, `nginx`, ...) |
| Parar (mantém dados) | `docker compose stop` |
| Reiniciar | `docker compose restart` |
| Desligar e remover containers (mantém volumes) | `docker compose down` |
| **Apagar tudo, inclusive dados** | `docker compose down -v` (cuidado!) |

**Atualizar a aplicação sem perder dados** (depois de um `git pull`):

```bash
./scripts/backup-db.sh --garage        # antes de qualquer atualização
docker compose build backend           # um por vez, só o que mudou
docker compose build nginx
docker compose build keycloak
docker compose up -d                   # recria só os serviços alterados
docker compose logs backend | grep -E "Migrating|Successfully applied"
```

Os dados ficam nos volumes `gambito-prod_postgres-data`, `gambito-prod_garage-meta`,
`gambito-prod_garage-data` e `gambito-prod_rabbitmq-data`, que sobrevivem a `up`, `down` e
rebuilds. Mudanças de esquema entram como novas migrations em
`backend/src/main/resources/db/migration` (em produção o Hibernate só valida).

## 4. Administrador inicial e primeiro login

O login é feito pelo Keycloak. O `keycloak-bootstrap` cria no realm, **só se ainda não existir**,
o usuário `ADMIN_USERNAME` com e-mail `ADMIN_EMAIL`, role `ADMIN` e a senha **temporária**
`ADMIN_INITIAL_PASSWORD`. As credenciais iniciais ficam **somente no `deploy/.env`**:

```bash
grep -E '^ADMIN_(USERNAME|EMAIL)=' deploy/.env      # usuário e e-mail
grep '^ADMIN_INITIAL_PASSWORD=' deploy/.env         # senha temporária (não cole em lugar nenhum)
```

Primeiro acesso, no navegador:

1. Abra `PUBLIC_URL` e clique em **Entrar** (ou abra `PUBLIC_URL/admin`).
2. Entre com o usuário e a senha temporária.
3. O Keycloak pede a **troca de senha** (ação obrigatória `UPDATE_PASSWORD`). A política do
   realm exige 8+ caracteres, com maiúscula, minúscula, dígito e caractere especial.
4. Em seguida pede para **configurar o autenticador TOTP**, porque o fluxo `Gambito Browser`
   exige OTP para quem tem a role `ADMIN`. Escaneie o QR code com Google Authenticator,
   FreeOTP ou Microsoft Authenticator e informe o código de 6 dígitos.
5. Nos próximos logins: usuário, senha e código TOTP.

Depois de trocar a senha, a `ADMIN_INITIAL_PASSWORD` do `.env` não vale mais (o bootstrap não
altera senha nem TOTP de um usuário existente). O console de administração do Keycloak fica em
`PUBLIC_URL/auth/admin` (usuário `KC_ADMIN_USER`, senha `KC_ADMIN_PASSWORD` do `.env`).

Os usuários locais da loja são criados no primeiro acesso de cada pessoa
(`obterOuCriarUsuarioLocal`); não existe senha no banco da loja.

## 5. Catálogo de demonstração e fotos

- **Catálogo:** `APP_SEED_DEMO='true'` (padrão do `setup-vps.sh` nesta VPS local) faz a migration
  `db/seed/V1.0.3.1__catalogo_demonstracao.sql` inserir o mesmo catálogo do `import.sql` de
  dev. **Só vale no primeiro start de um banco novo**: a migration fica registrada como aplicada
  mesmo quando desligada. Num ambiente real, `APP_SEED_DEMO='false'` antes da primeira subida.
- **Fotos:** o `scripts/seed-imagens.sh` envia as fotos de `scripts/seed-imagens/` pela API
  (`POST /admin/{tipo}/{id}/imagens`), com um token de ADMIN. É idempotente. As fotos ficam no
  Garage e são servidas pelo backend em `/api/imagens/{id}`.

O token precisa ser de um ADMIN. Como o admin real usa TOTP no navegador, o caminho mais simples
é um admin temporário com senha aleatória, apagado no fim (o client `backend-api` ainda tem
*direct grant* ligado; veja a seção 11). Na raiz do repositório:

```bash
cd deploy
export SEED_PW="$(openssl rand -base64 18 | tr -dc A-Za-z0-9 | head -c 14)#9Aa"
docker compose exec -T -e SEED_PW keycloak bash -c '
  K=/opt/keycloak/bin/kcadm.sh; C="--config /tmp/k.cfg"; R=xadrez-e-comerce
  $K config credentials $C --server http://localhost:8080/auth --realm master --user "$KEYCLOAK_ADMIN" --password "$(cat /run/secrets/kc_admin_password)"
  $K create users $C -r $R -s username=seed-fotos -s enabled=true -s email=seed-fotos@gambito.local -s emailVerified=true -s firstName=Seed -s lastName=Fotos
  $K set-password $C -r $R --username seed-fotos --new-password "$SEED_PW"
  $K add-roles $C -r $R --uusername seed-fotos --rolename ADMIN'
SECRET="$(sed -n "s/^KC_BACKEND_API_SECRET='\(.*\)'$/\1/p" .env)"
export TOKEN="$(curl -s http://localhost/auth/realms/xadrez-e-comerce/protocol/openid-connect/token \
  --data-urlencode grant_type=password --data-urlencode client_id=backend-api \
  --data-urlencode "client_secret=$SECRET" --data-urlencode username=seed-fotos \
  --data-urlencode "password=$SEED_PW" | jq -r .access_token)"
cd .. && API_URL=http://localhost/api ./scripts/seed-imagens.sh && cd deploy
docker compose exec -T keycloak bash -c '
  K=/opt/keycloak/bin/kcadm.sh; C="--config /tmp/k.cfg"; R=xadrez-e-comerce
  $K config credentials $C --server http://localhost:8080/auth --realm master --user "$KEYCLOAK_ADMIN" --password "$(cat /run/secrets/kc_admin_password)"
  $K delete users/$($K get users $C -r $R -q username=seed-fotos -q exact=true --fields id --format csv --noquotes) $C -r $R'
unset TOKEN SEED_PW SECRET
```

Com `PUBLIC_URL` em ts.net, troque `http://localhost` pelo endereço ts.net no `curl` do token
(o issuer do token tem de ser o público); o `API_URL` pode continuar `http://localhost/api`.

## 6. E-mail (SMTP)

O backend (Quarkus Mailer, e-mails de pedido via outbox + RabbitMQ) e o realm do Keycloak
(redefinição de senha) usam **o mesmo SMTP e o mesmo remetente** do `.env`: `SMTP_HOST`,
`SMTP_PORT`, `SMTP_START_TLS`, `SMTP_USERNAME`, `SMTP_PASSWORD` e `SMTP_FROM`
(`'Nome <email>'`; o bootstrap separa nome e endereço para o realm).

- **Gmail:** `smtp.gmail.com`, porta `587`, `SMTP_START_TLS='REQUIRED'`, usuário = a conta,
  senha = **senha de app** de 16 letras (não a senha da conta). O remetente tem de ser a conta.
- **MailHog (alternativa de teste):** `SMTP_HOST='mailhog'`, `SMTP_PORT='1025'`,
  `SMTP_START_TLS='DISABLED'`, usuário e senha vazios, e suba com
  `docker compose --profile mail-teste up -d`. A interface web não é publicada:
  - pela API, sem expor nada: `docker compose exec mailhog wget -qO- http://localhost:8025/api/v2/messages | jq '.items[].Content.Headers.Subject'`
  - pela interface, por túnel só no 127.0.0.1 enquanto precisar:
    `docker run --rm -p 127.0.0.1:8025:8025 --network gambito-prod-interna alpine/socat TCP-LISTEN:8025,fork TCP:mailhog:8025`
    e abra <http://127.0.0.1:8025>; Ctrl+C fecha o túnel.

Para acompanhar os e-mails de pedido:
`docker compose exec -T postgres psql -U postgres -d gambito -c "select id, tipo_evento, tentativas, email_enviado_em from pedido_email_outbox order by id"`.

**Comportamento conhecido (código do backend, não do deploy):** com SMTP com STARTTLS (Gmail),
**o primeiro e-mail depois de cada start do backend** fica preso até o timeout do mailer
(60 s) e é reenviado pelo outbox na próxima tentativa (até 5 min depois); os seguintes saem em
cerca de 1 s. A conexão SMTP só começa quando o consumidor `@Blocking` (`ConsumidorEmailPedido`)
libera a espera. O e-mail não se perde, só atrasa.

## 7. Login com Google

O IdP `google` do realm fica ligado quando `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` estão no
`.env` (o setup preenche o client ID a partir do `backend/realm-export.json`). O bootstrap
reconcilia a configuração a cada `docker compose up -d` e mantém o resto do export: fluxo
pós-login `Gambito Post Broker OTP` (OTP também para ADMIN que entra pelo Google),
`updateProfileFirstLoginMode` e `trustEmail`. Quem entra pelo Google recebe as default roles do
realm, que incluem `CLIENTE` (o `/me` e o checkout funcionam).

**No Google Cloud** (APIs e serviços → Credenciais → o client OAuth "Aplicativo da Web"),
cadastre para a URL ts.net:

| Campo | Valor |
|---|---|
| Origens JavaScript autorizadas | `https://gambito-store.tail17a9ca.ts.net` |
| URIs de redirecionamento autorizados | `https://gambito-store.tail17a9ca.ts.net/auth/realms/xadrez-e-comerce/broker/google/endpoint` |

(Em geral: `PUBLIC_URL` e `PUBLIC_URL/auth/realms/xadrez-e-comerce/broker/google/endpoint`.
Para testar em localhost, cadastre também `http://localhost` e
`http://localhost/auth/realms/xadrez-e-comerce/broker/google/endpoint`.)

- **O app está em modo "Testando"** na tela de consentimento OAuth: só os e-mails cadastrados em
  *Usuários de teste* conseguem entrar. Para a apresentação, cadastre lá as contas que vão usar
  o botão (ou publique o app).
- **Desligar o Google:** esvazie `GOOGLE_CLIENT_SECRET=''` no `.env` e rode
  `docker compose up -d --force-recreate --no-deps keycloak-bootstrap`. O botão some da tela de login e o
  resto funciona normalmente. Para religar, volte o secret e rode o mesmo comando.

## 8. Backup e restore

```bash
./scripts/backup-db.sh             # bancos gambito e keycloak, sem parar nada
./scripts/backup-db.sh --garage    # + fotos (para backend e Garage por alguns segundos)
ls -l backups/                     # <banco>-AAAAMMDD-HHMMSS.sql.gz e garage-....tar.gz (chmod 600)
```

`deploy/backups/` é ignorado pelo Git. Copie os arquivos para fora da máquina (outro disco,
nuvem) com frequência.

**Restore de um banco** (o dump tem `--clean --if-exists` e recria os objetos):

```bash
docker compose stop backend keycloak
gunzip -c backups/gambito-AAAAMMDD-HHMMSS.sql.gz | docker compose exec -T postgres psql -U postgres -d gambito -v ON_ERROR_STOP=1
gunzip -c backups/keycloak-AAAAMMDD-HHMMSS.sql.gz | docker compose exec -T postgres psql -U postgres -d keycloak -v ON_ERROR_STOP=1
docker compose up -d
```

**Restore das fotos (Garage)**, com o mesmo `.env` (mesmo `GARAGE_RPC_SECRET` e chave S3):

```bash
docker compose stop backend garage
docker run --rm -v gambito-prod_garage-meta:/garage/meta -v gambito-prod_garage-data:/garage/data \
  -v "$PWD/backups:/backup:ro" alpine:3 sh -c 'rm -rf /garage/meta/* /garage/data/* && tar xzf /backup/garage-AAAAMMDD-HHMMSS.tar.gz -C /'
docker compose up -d
```

Guarde também uma cópia do `deploy/.env`, num lugar seguro e separado: sem ele os volumes e os
backups não abrem (senhas do Postgres, segredos do Garage e do Keycloak).

## 9. Acesso pelo Tailscale (Funnel) na apresentação

URL pública: **`https://gambito-store.tail17a9ca.ts.net`** (o `Self.DNSName` deste PC no
`tailscale status --json`).

**Por que HTTPS é obrigatório:**

1. O login usa Authorization Code + **PKCE S256**; o `keycloak-js` 26.2.4 calcula o desafio
   com `crypto.subtle` (Web Crypto) e, sem ela, falha com `Error('Web Crypto API is not available.')`
   (`node_modules/keycloak-js/lib/keycloak.js`). O navegador só oferece `crypto.subtle` em
   **contexto seguro** (HTTPS, ou `http://localhost`), conforme a MDN (SubtleCrypto).
2. O realm usa `sslRequired=external`: só IPs privados (localhost, 10.x, 172.16-31.x, 192.168.x)
   podem usar HTTP. Os IPs do Tailscale (100.64.0.0/10) não são privados para o Keycloak.
   Testado aqui: com `PUBLIC_URL` em http, um cliente com `X-Forwarded-For: 100.101.102.103`
   recebe **400 "HTTPS required"**; com `PUBLIC_URL` em https, o mesmo cliente recebe a tela de
   login (o Nginx envia `X-Forwarded-Proto: https` a partir do `PUBLIC_URL`).

**`tailscale serve`/`funnel` x `tailscale cert` com TLS no Nginx:** usamos o **Funnel/Serve**.
O tailscaled termina o TLS com certificado automático (e renovado sozinho) e encaminha HTTP para
o Nginx em `127.0.0.1:80`; o Nginx e o compose não mudam, só o `PUBLIC_URL`. Com `tailscale cert`
o Nginx teria de montar o certificado, escutar 443 e renovar a cada 90 dias à mão.
O **Funnel** publica na internet (o celular no 4G acessa sem Tailscale); o **Serve** publica só
para dispositivos da tailnet.

**No painel do Tailscale** (<https://login.tailscale.com/admin>), uma vez:
DNS → **MagicDNS** ligado e **HTTPS Certificates** ligado; para o Funnel, a política de acesso
precisa do atributo `funnel` para este nó (o próprio `tailscale funnel` mostra o link para
habilitar, se faltar).

### Passo a passo (você roda)

```bash
cd ~/xadrez_e_comerce/deploy
tailscale status --json | jq -r .Self.DNSName     # gambito-store.tail17a9ca.ts.net.
sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL='https://gambito-store.tail17a9ca.ts.net'#" .env
docker compose up -d                              # recria nginx, keycloak, backend e o bootstrap
docker compose ps                                 # tudo healthy; keycloak-bootstrap Exited (0)
sudo tailscale funnel --bg 80                     # HTTPS público -> http://127.0.0.1:80
tailscale funnel status
```

Teste de fora: no celular, **com o Wi-Fi desligado (4G)**, abra
`https://gambito-store.tail17a9ca.ts.net`, navegue no catálogo, recarregue `/catalogo/1` e faça
login. Do próprio PC: `curl -s https://gambito-store.tail17a9ca.ts.net/api/q/health/ready`.

> ⚠️ **Depois de trocar o `PUBLIC_URL` para o endereço ts.net, a loja funciona SÓ por esse
> endereço, inclusive neste PC.** `http://localhost` continua abrindo a SPA, mas o login falha
> (os redirect URIs, o issuer dos tokens e o hostname do Keycloak passam a ser o ts.net). Use
> `https://gambito-store.tail17a9ca.ts.net` também no seu navegador.

**Desligar o Funnel e voltar para localhost:**

```bash
sudo tailscale funnel reset
cd ~/xadrez_e_comerce/deploy
sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL='http://localhost'#" .env
docker compose up -d
```

## 10. Levar para uma VM Debian 13 no Proxmox

1. VM com 4 GB de RAM (2 vCPU), disco de 20 GB+; instale `docker-ce` e o plugin
   `docker-compose-plugin` pelo repositório oficial do Docker, além de `openssl`, `jq`, `curl` e
   `git`. No Docker Engine do Linux a porta 80 publica sem restrição.
2. Instale o Tailscale (`curl -fsSL https://tailscale.com/install.sh | sh`), `sudo tailscale up`
   e anote o `Self.DNSName` (`tailscale status --json | jq -r .Self.DNSName`).
3. `git clone` do repositório e `cd deploy`.
4. Dados novos: `PUBLIC_URL=https://<maquina>.<tailnet>.ts.net ./scripts/setup-vps.sh`
   (depois preencha SMTP e Google no `.env`). **Ou** migrando deste PC: copie o `deploy/.env`
   (por `scp`, nunca pelo Git), os backups dos bancos e o `garage-*.tar.gz`, rode o
   `setup-vps.sh` (mantém o `.env`), suba e restaure (seção 8).
5. No `.env` muda só: `PUBLIC_URL='https://<maquina>.<tailnet>.ts.net'` (dele derivam o
   `KC_HOSTNAME`, os redirect URIs/web origins do `frontend-app` e o issuer do backend). Se
   necessário, `APP_SEED_DEMO='false'` antes da primeira subida.
6. Build um serviço por vez e `docker compose up -d`.
7. `sudo tailscale serve --bg 80` (só tailnet) ou `sudo tailscale funnel --bg 80` (internet).
8. Google Cloud: cadastre a nova origem e a nova URI de redirecionamento (seção 7).
9. Agende o backup (`crontab -e`: `0 3 * * * /caminho/deploy/scripts/backup-db.sh --garage`) e
   a cópia de `deploy/backups/` para fora da VM.

## 11. Segurança: decisões e pendências

- **Pendente:** o client `backend-api` continua com **Direct Access Grants (password grant)
  ligado**, como no export. Foi usado nos testes automatizados e no seed das fotos. **Deve ser
  desligado depois** (Clients → backend-api → Capability config → Direct access grants: Off),
  quando não for mais necessário.
- **Pendente:** CSP e HSTS no Nginx; restringir `PUBLIC_URL/auth/admin` (console do Keycloak) à
  tailnet; backup automático e off-site.
- O console do Keycloak e o `/api/q/health` ficam acessíveis pela URL pública.
- O service account do `backend-api` tem `realm-management/realm-admin` (igual ao export; a
  importação de um realm novo não aplicava esse mapeamento, e o bootstrap o garante).
- Nenhum segredo vai para o Git: `deploy/.env`, `deploy/backups/`, `*.sql.gz`, `*.tar.gz`,
  `*.pem` e `*.key` estão no `.gitignore`.

## 12. Problemas comuns

| Sintoma | Causa / solução |
|---|---|
| "HTTPS required" no login | Acesso por um IP que não é local com `PUBLIC_URL` em http. Use a URL ts.net (HTTPS) no `PUBLIC_URL` e no navegador. |
| Login volta com erro de redirect URI | O navegador está num endereço diferente do `PUBLIC_URL`. Use exatamente o `PUBLIC_URL`. |
| `keycloak-bootstrap` com `Exited (1)` | `docker compose logs keycloak-bootstrap`. Senha do admin inicial fora da política do realm, ou client inexistente. |
| `PUT /me/perfil` responde 502 | O backend não consegue usar a API admin do Keycloak: confira o `KC_BACKEND_API_SECRET` e rode `docker compose up -d --force-recreate --no-deps keycloak-bootstrap`. |
| Docker Desktop parou durante um build | earlyoom (seção 1). Reinicie o Docker Desktop e builde um serviço por vez. |
| Primeiro e-mail após um restart atrasou | Comportamento conhecido (seção 6); o outbox reenvia em até 5 min. |

## 13. Scripts `subir.sh` e `parar.sh`

**`deploy/scripts/subir.sh [timeout_s]`** (padrão 600 s), para o PC recém-ligado:

1. se `docker info` não responde, roda `systemctl --user start docker-desktop` e espera até 120 s;
2. `docker compose up -d` em `deploy/` (não faz build: as imagens já precisam existir);
3. espera cada serviço ficar **healthy** (os sem healthcheck, `running`; o `keycloak-bootstrap`,
   terminado com código 0). Se um ficar `unhealthy` ou terminar com erro, ou se o tempo acabar,
   para com a mensagem dizendo **qual** serviço e o comando de log;
4. `sudo tailscale funnel --bg 80` e mostra a URL pública (avisa se o `PUBLIC_URL` do `.env` for
   outro endereço).

Antes de subir, confere se o `.env` tem as chaves `MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET`
(o compose não sobe sem elas; vazias valem). Não imprime o `.env` nem segredos.

**`deploy/scripts/parar.sh`**: `sudo tailscale funnel reset` e `docker compose stop`. Nunca usa
`down -v`: os volumes (banco, imagens, filas) ficam intactos.

## 14. Pix (Mercado Pago)

O Pix pode ser **real**, pela API de Payments do Mercado Pago (Checkout Transparente). Cartão e
boleto continuam simulados. Sem configuração nada muda: `PIX_GATEWAY=simulado` é o padrão (dev,
testes e esta stack).

### Variáveis (`deploy/.env`)

| Variável | Papel |
|---|---|
| `PIX_GATEWAY` | `simulado` (padrão) ou `mercadopago`. Com `mercadopago` e token vazio o backend **não sobe** (mensagem clara no log, sem mostrar valores). |
| `PIX_VALOR_DEMO` | Opcional. Valor fixo cobrado em todo Pix (ex.: `'1.00'`) em vez do total; a tela avisa "Ambiente de demonstração: este Pix cobra R$ 1,00". |
| `MP_ACCESS_TOKEN` | Access token (Suas integrações → aplicação → **Credenciais**). Vira o Docker Secret `mp_access_token`. |
| `MP_WEBHOOK_SECRET` | Assinatura secreta dos webhooks (Suas integrações → aplicação → **Webhooks**). Secret `mp_webhook_secret`. Vazia = todo webhook recusado (401); a reconciliação ainda atualiza. |

As duas chaves `MP_*` **precisam existir** no `.env`, mesmo vazias (`MP_ACCESS_TOKEN=''`): com a
chave ausente o `docker compose up` falha ("environment variable ... required by secret ... is not
set"). O `setup-vps.sh` avisa, sem alterar um `.env` existente.

**URL do webhook:** `${PUBLIC_URL}/api/webhooks/mercadopago`, ou seja,
`https://gambito-store.tail17a9ca.ts.net/api/webhooks/mercadopago`. O backend só envia
`notification_url` na cobrança quando o `PUBLIC_URL` é `https://` (com o Funnel ligado).

**Como funciona:** a cobrança vence em 30 min (+1 min de folga, porque o Mercado Pago exige pelo
menos 30 min). O webhook só é aceito com `x-signature` válida (HMAC-SHA256, tolerância de 5 min no
`ts`) e **não confia no corpo**: consulta `GET /v1/payments/{id}`. Aprovado → pedido PAGO e e-mail;
recusado/cancelado/vencido → "Tentar outro pagamento" / "Gerar novo Pix". A cada 2 min a
reconciliação consulta os Pix pendentes (cobre webhook perdido com o Funnel desligado). O
"Estornar pagamento" do admin faz o reembolso **real** (`POST /v1/payments/{id}/refunds`) e só
marca ESTORNADO quando a API aprova; recusa vira mensagem legível na tela.

### Colocar as credenciais sem expor

Nada de colar token na linha de comando (fica no histórico). Em `deploy/`:

```bash
cd ~/xadrez_e_comerce/deploy
read -rs -p 'MP_ACCESS_TOKEN: ' MP_TOKEN; echo
read -rs -p 'MP_WEBHOOK_SECRET: ' MP_SECRET; echo
MP_TOKEN="$MP_TOKEN" MP_SECRET="$MP_SECRET" python3 - <<'PY'
import os, re
p = ".env"; s = open(p).read()
for k, v in (("MP_ACCESS_TOKEN", os.environ["MP_TOKEN"]), ("MP_WEBHOOK_SECRET", os.environ["MP_SECRET"])):
    linha = f"{k}='{v}'"
    if re.search(rf"^{k}=", s, re.M):
        s = re.sub(rf"^{k}=.*$", lambda m: linha, s, flags=re.M)
    else:
        s = s.rstrip("\n") + "\n" + linha + "\n"
open(p, "w").write(s)
PY
unset MP_TOKEN MP_SECRET
grep -c '^MP_' .env        # deve mostrar 2 (não mostra os valores)
```

Ligar o gateway (e, para a demonstração, cobrar R$ 1,00):

```bash
sed -i "s/^PIX_GATEWAY=.*/PIX_GATEWAY='mercadopago'/" .env
grep -q '^PIX_VALOR_DEMO=' .env && sed -i "s/^PIX_VALOR_DEMO=.*/PIX_VALOR_DEMO='1.00'/" .env \
  || echo "PIX_VALOR_DEMO='1.00'" >> .env
```

Depois de atualizar o código (`git pull`), reconstrua **um por vez** e suba:

```bash
docker compose build backend
docker compose build nginx
docker compose up -d
docker compose logs backend | grep -E "Pix:|V1_0_4|Successfully applied"
```

### Testar com as credenciais de TESTE

1. Credenciais: Suas integrações → aplicação → **Credenciais** → ambiente **Teste**; use o
   access token de teste no passo acima.
2. Webhook: Suas integrações → aplicação → **Webhooks → Configurar notificações** → aba/URL de
   **modo de teste**: `https://gambito-store.tail17a9ca.ts.net/api/webhooks/mercadopago`, evento
   **Pagamentos**, **Salvar**. A assinatura secreta aparece ali (é ela no `MP_WEBHOOK_SECRET`).
3. `./scripts/subir.sh` (Funnel ligado) e confira a rota de fora:
   `curl -s -o /dev/null -w '%{http_code}\n' -X POST https://gambito-store.tail17a9ca.ts.net/api/webhooks/mercadopago`
   → `401` (rota no ar, sem assinatura).
4. Faça um pedido com Pix (use um e-mail de cliente **diferente** do da sua conta Mercado Pago).
   O pedido mostra QR Code, copia-e-cola e a contagem.
5. Simular notificação: no painel de Webhooks use a opção de **simular** o envio. O id simulado não
   existe na loja: o backend responde **200** e ignora (prova que a assinatura bateu). Se aparecer
   `Webhook do Mercado Pago recusado: assinatura INVALIDA` no log, o `MP_WEBHOOK_SECRET` não é o da
   URL de teste.
6. Aprovar o Pix de teste: **a documentação consultada não descreve como aprovar um Pix com
   credenciais de teste** (a página de compra de teste só cobre cartões). O que dá para validar em
   teste: criação da cobrança, QR, assinatura do webhook e expiração (após 31 min a tela mostra
   "Pix expirado" → "Gerar novo Pix"). A aprovação ponta a ponta fica para o Pix real de R$ 1,00.

Logs úteis (não contêm token, assinatura nem dados pessoais):
`docker compose logs -f backend | grep -iE "pix|mercado pago|webhook|reembolso"`.

### Trocar para PRODUÇÃO e fazer um Pix real de R$ 1,00

1. Suas integrações → aplicação → **Credenciais de produção** (pode pedir dados do negócio).
2. Grave o token de produção com o bloco `read -rs` acima; em **Webhooks**, configure a URL em
   **modo produção** (mesma URL) e grave a assinatura de produção no `MP_WEBHOOK_SECRET`.
3. `PIX_GATEWAY='mercadopago'` e `PIX_VALOR_DEMO='1.00'`; `docker compose up -d` (recria o backend).
4. Faça um pedido, pague o Pix de R$ 1,00 pelo app do banco. Em segundos o webhook chega e a tela
   muda para **Pagamento aprovado** sozinha; o e-mail de pagamento aprovado sai pelo outbox. Sem
   webhook (Funnel desligado), a reconciliação aprova em até 2 min depois que o Funnel voltar.
5. Para cobrar o total de verdade: `PIX_VALOR_DEMO=''` e `docker compose up -d`.

### Testar o estorno real

1. Admin → **Pedidos** → no pedido PAGO com Pix real, **Estornar pagamento**.
2. Aprovado pelo Mercado Pago → pedido e pagamento ESTORNADO, estoque devolvido. Em contingência
   (`in_process`) aparece "Reembolso em processamento…" e o webhook conclui depois.
3. Se a API recusar (saldo insuficiente na conta, prazo, pagamento em estado inválido), o pedido
   continua PAGO e a mensagem do Mercado Pago (com o código) aparece na tela do admin.
4. O valor volta para a conta de onde saiu o Pix; confira também em Atividades no Mercado Pago.

**Voltar ao simulado:** `PIX_GATEWAY='simulado'` e `docker compose up -d`. Os pagamentos já
feitos pelo Mercado Pago continuam consultando/estornando pelo Mercado Pago (o gateway fica
gravado em cada pagamento), então mantenha o token enquanto houver pedidos desses.

