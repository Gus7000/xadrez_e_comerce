# ♟️ Gambito Store - E-commerce de Xadrez

## Índice

1. [Visão geral](#visão-geral)
2. [Funcionalidades](#funcionalidades)
3. [Como rodar em desenvolvimento](#como-rodar-em-desenvolvimento)
   - [Infraestrutura avulsa (Docker)](#infraestrutura-avulsa-docker)
   - [Painel administrativo (Angular)](#painel-administrativo-angular)
   - [MCP do Google Stitch (Claude Code)](#mcp-do-google-stitch-claude-code)
4. [Produção no PC](#produção-no-pc)
5. [Testes](#testes)
6. [API](#api)
7. [Imagens (S3/Garage)](#imagens-s3garage)
8. [Referência do Quarkus](#referência-do-quarkus)

## Visão geral

Projeto criado na aula da faculdade. A `main` é usada para o projeto; a branch `aula` guarda os códigos
feitos em aula, para apoio.

Loja virtual de conjuntos de xadrez (tabuleiro + kit de peças + relógio opcional), com storefront e painel
administrativo:

- **Backend:** Java 25 + [Quarkus](https://quarkus.io/) (REST, Hibernate ORM com Panache, Flyway em
  produção), PostgreSQL, RabbitMQ para os e-mails e S3 no [Garage](https://garagehq.deuxfleurs.fr/) para as imagens.
  Detalhes do backend em [`backend/README.md`](backend/README.md).
- **Frontend:** Angular (`frontend/`), loja em `/` e painel em `/admin`.
- **Autenticação:** Keycloak (realm `xadrez-e-comerce`, OIDC com PKCE). A API não tem endpoints de login;
  ela só valida o JWT.

## Funcionalidades

- **Catálogo** de conjuntos, peças, kits, tabuleiros e relógios (analógico e digital), com busca e filtros.
- **Checkout** com prévia dos totais (`POST /me/pedidos/previa`), endereço com busca de CEP (ViaCEP) e
  expiração automática do pedido não pago em 72 horas.
- **Cupons de desconto** (`FIXO`, `PERCENTUAL` e `FRETEGRATIS`), validados no carrinho antes de fechar o pedido.
- **Avaliações com compra verificada:** só avalia quem recebeu o conjunto (pedido `ENTREGUE`); o ADMIN modera.
  Regras e rotas em [`backend/README.md`](backend/README.md#avaliações-de-produtos).
- **Pagamentos:** Pix real pelo **Mercado Pago** (API de Payments, webhook com assinatura `x-signature`,
  reconciliação periódica dos Pix pendentes e estorno real); cartão de crédito, débito e boleto são simulados.
  Sem credenciais, o Pix também roda simulado (`PIX_GATEWAY=simulado`, o padrão).
- **E-mails HTML** de pedido criado, pagamento aprovado/recusado, pedido enviado e entregue, pelo padrão
  outbox + RabbitMQ (ver [E-mails de pedido](#e-mails-de-pedido)).
- **Acessibilidade:** painel com tamanho de texto, espaçamento, alto contraste, fonte legível, destaque de
  links, tons de cinza e pausa de animações, mais um leitor de voz (Web Speech API), na loja e no admin.
- **Imagens:** até 5 fotos por produto e foto de perfil, com pré-visualização e recorte no navegador antes
  do envio; o backend converte tudo para WebP.
- **Login pelo Keycloak** com usuário/senha ou Google, tema visual da loja e TOTP obrigatório para quem tem
  a role `ADMIN`.

## Como rodar em desenvolvimento

Passo a passo para rodar tudo do zero em desenvolvimento. **Nada usa AWS**: o S3 é o
[Garage](https://garagehq.deuxfleurs.fr/) local, em `localhost:3900`. Não crie conta AWS nem rode `aws configure`.

Pré-requisitos: Docker (com Compose), Java 25, Node 24 e `psql` (para o seed).

**1. Variáveis de ambiente (fora do Git).** Os dois arquivos saem do `.env.example` da raiz:

```bash
cp .env.example .env                 # lido pelo docker compose
sed -i "s|^GARAGE_RPC_SECRET=.*|GARAGE_RPC_SECRET=$(openssl rand -hex 32)|; s|^GARAGE_ADMIN_TOKEN=.*|GARAGE_ADMIN_TOKEN=$(openssl rand -base64 32)|" .env
```

Crie também o `backend/.env` (lido pelo Quarkus) com `KEYCLOAK_API_SECRET`, `S3_ACCESS_KEY`,
`S3_SECRET_KEY`, as credenciais do RabbitMQ copiadas do `.env` da raiz e as configurações de SMTP
da loja. O modelo, com valores de exemplo, está no final do `.env.example`. Os dois `.env` são
ignorados pelo Git.

**Variáveis do Pix.** O backend lê `PIX_GATEWAY` (`simulado`, o padrão, ou `mercadopago`), `PIX_VALOR_DEMO`
(opcional), `MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET`. No dev nenhuma é necessária: sem elas o Pix é simulado.
O modelo comentado está em [`deploy/.env.example`](deploy/.env.example) e o passo a passo das credenciais na
seção 14 de [`docs/DEPLOY_VPS_LOCAL.md`](docs/DEPLOY_VPS_LOCAL.md).

**2. Garage (object storage S3).**

```bash
docker compose up -d garage          # só o Garage; não mexe em outros containers
./infra/garage-init.sh               # layout do nó, bucket gambito-imagens e chave gambito-app (pode repetir)
docker compose exec -T garage /garage key info --secret-key gambito-app
```

O `garage-init.sh` mostra o Access Key ID. O último comando mostra o secret: copie os dois para
`S3_ACCESS_KEY`/`S3_SECRET_KEY` no `backend/.env` (e no `.env` da raiz, se quiser usar o aws-cli).

**3. PostgreSQL e Keycloak.** Use os que você já tem (PostgreSQL em `localhost:5432` com o banco do
`application.properties`, Keycloak em `localhost:8180`) ou suba os do compose, se as portas estiverem livres:

```bash
docker compose --profile completo up -d postgres keycloak rabbitmq
```

No Keycloak, importe o `backend/realm-export.json` (realm `xadrez-e-comerce`), copie o *Client secret* do
client `backend-api` (Clients → backend-api → Credentials) para `KEYCLOAK_API_SECRET` no `backend/.env`,
e crie os usuários/roles e o client `frontend-app` como descrito em
[Painel administrativo (Angular)](#painel-administrativo-angular).
O Compose monta o tema de login Gambito. Para um realm já existente, selecione `gambito-login` em
Realm settings → Themes → Login theme. O tema de e-mail para redefinição de senha também é `gambito-login`;
selecione-o em Realm settings → Themes → Email theme para realms existentes. O provedor Google está no realm,
mas suas credenciais de desenvolvimento devem ser configuradas diretamente no Keycloak e não salvas no export.
O RabbitMQ fica em `localhost:5672`; a interface de administração fica em `http://localhost:15672`
e usa `RABBITMQ_USER`/`RABBITMQ_PASSWORD` do `.env` da raiz.

**4. Backend.**

```bash
cd backend && ./mvnw quarkus:dev     # http://localhost:8080 (Swagger em /q/swagger-ui)
```

O banco é recriado a cada subida (`drop-and-create`) e o `import.sql` repõe o catálogo de exemplo.
O `pom.xml` já passa `--enable-native-access=ALL-UNNAMED` para o dev mode e os testes (exigido pela lib
WebP no Java 25); fora do Maven, `java -jar target/quarkus-app/quarkus-run.jar` já recebe isso pelo manifesto.

#### E-mails de pedido

O backend grava cada evento na outbox (`pedido_email_outbox`) na mesma transação que altera o pedido;
um job publica os eventos no RabbitMQ e um consumidor monta o e-mail HTML (templates em
`backend/src/main/resources/templates/emails/`) e envia pelo SMTP. São notificados: pedido criado,
pagamento aprovado ou recusado, pedido enviado e entregue.

No modo de desenvolvimento, o mock de e-mail do Quarkus é desativado para usar o SMTP configurado.
Inicie o MailHog local ou configure um SMTP real no `backend/.env`; os testes continuam usando o mock.

Por padrão, o SMTP aponta para o MailHog (`localhost:1025`, interface em `http://localhost:8025`).
Essa configuração é independente do SMTP do Keycloak. Para enviar pela conta Gmail usada no Keycloak,
configure no `backend/.env` `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_START_TLS=REQUIRED`,
`SMTP_FROM`, `SMTP_USERNAME` e `SMTP_PASSWORD` (senha de app). Nunca coloque essa senha no repositório.
O backend habilita `PLAIN`/`LOGIN` para autenticar no Gmail com senha de app, protegida pelo STARTTLS.
Se RabbitMQ ou SMTP estiver indisponível, os eventos continuam registrados e tentativas são refeitas.

O banco local é recriado ao reiniciar o backend; portanto, a Outbox também reinicia junto com os dados
de desenvolvimento. A garantia de recuperação após reinício depende de usar um banco persistente.

**5. Frontend.**

```bash
cd frontend && npm install && npx ng serve   # loja em http://localhost:4200, painel em /admin
```

**6. Usuários e pedidos de demonstração.** Entre no painel como ADMIN e abra **Usuários** (isso chama
`/admin/usuarios` e sincroniza os usuários do Keycloak na tabela `usuario`). Depois rode o seed, na pasta `backend/`:

```bash
PGPASSWORD='sua_senha' psql -h localhost -U topicos1 -d topicos1db -f scripts/seed-demo-pedidos.sql
```

O seed exige os usuários `janio@gmail.com`, `neto@joao.com` e `samuel@gmail.com` já sincronizados e é
idempotente. Como o banco é recriado a cada `quarkus:dev`, repita o passo 6 depois de reiniciar o backend.

**7. Fotos de exemplo do catálogo.** As fotos dos conjuntos, tabuleiros, peças e relógios ficam em
`scripts/seed-imagens/` e são enviadas pela API de admin (não vão para o `import.sql` nem para o front).
Com o backend **no ar**, na raiz do repositório:

```bash
read -rs TOKEN && export TOKEN       # cole um access token de usuário ADMIN (não fica no histórico)
./scripts/seed-imagens.sh            # API_URL=http://localhost:8080 por padrão
```

Para pegar o token: entre no painel como ADMIN, abra o DevTools → Network, clique numa chamada `/admin/...`
e copie o valor do cabeçalho `Authorization` sem o `Bearer `. O script é idempotente (rodar de novo não
duplica), respeita o limite de 5 fotos por item e imprime um resumo no fim. **Como o banco e as imagens
somem a cada reinício do `quarkus:dev`, rode o script de novo depois de reiniciar o backend.**
Licenças e autores das fotos: [`docs/CREDITOS-IMAGENS.md`](docs/CREDITOS-IMAGENS.md).

### Infraestrutura avulsa (Docker)

Alternativa ao Compose do passo 3: sobe Keycloak e MailHog com `docker run`.

O Keycloak fica na porta `8180` (para não conflitar com a porta padrão do Quarkus), com o tema
`gambito-login` montado e o usuário/senha do administrador definidos por variável:

```bash
docker run -d \
  --name keycloak \
  -p 8180:8080 \
  -v "$PWD/backend/themes/gambito-login:/opt/keycloak/themes/gambito-login:ro" \
  -e KEYCLOAK_ADMIN=admin \
  -e KEYCLOAK_ADMIN_PASSWORD=admin \
  quay.io/keycloak/keycloak:25.0.2 \
  start-dev 
docker run -d \
  --name mailhog \
  -p 1025:1025 \
  -p 8025:8025 \
  mailhog/mailhog
```

O RabbitMQ pode ser iniciado separadamente pelo Compose, usando as credenciais do `.env` da raiz:

```bash
docker compose --profile completo up -d rabbitmq
```

O tema personalizado é selecionado no `realm-export.json`. Para ativar o Google em um realm importado,
configure as credenciais do provedor Google no Admin Console do Keycloak e cadastre no Google a URI de
redirecionamento exibida pelo Keycloak para esse provedor. Não coloque client secrets no repositório.
Notas sobre o fluxo de OTP e sobre regenerar o secret do `backend-api` depois do import estão em
[`backend/README.md`](backend/README.md).

### Painel administrativo (Angular)

1. Suba Keycloak, PostgreSQL e o backend (`./mvnw clean quarkus:dev`).
2. O `realm-export.json` **não traz usuários**. Crie um usuário no realm `xadrez-e-comerce`
   (Users → Add user, defina a senha em Credentials com *Temporary* desligado) e atribua a role **ADMIN**
   em *Role mapping → Assign role → Filter by realm roles*. No primeiro login após receber a role, o
   administrador configura um autenticador TOTP; nos logins seguintes, informa o código. Usuários sem
   `ADMIN` continuam entrando sem OTP. Se o usuário já tinha uma sessão ativa no Keycloak ao receber a
   role, encerre essa sessão para que o próximo login passe pelo novo fluxo.
3. Crie o client **público** do Angular (uma vez): Clients → Create client → Client ID `frontend-app`,
   *Client authentication* **Off**, só **Standard flow** marcado, PKCE **S256**,
   Valid redirect URIs `http://localhost:4200/*`, Valid post logout redirect URIs `http://localhost:4200/*`,
   Web origins `http://localhost:4200`.
4. `cd frontend && npm install && npx ng serve` e abra <http://localhost:4200/admin>: o painel redireciona
   para o login do Keycloak (Authorization Code + PKCE) e volta logado; o token é renovado sozinho.
   Se o Keycloak estiver fora do ar, o botão **Sessão** aceita colar um access token como alternativa.
   A tela mantém usuário/senha e oferece a opção de entrar com Google no tema visual do storefront.

Telas: Dashboard, Conjuntos (lista + montagem), Componentes (peças, kits, tabuleiros, relógios),
Pedidos (kanban com confirmação/recusa simulada, estorno, envio e entrega), Cupons, Avaliações (moderação),
Usuários e Cadastros auxiliares (fabricantes, materiais, domínios). Pix do Mercado Pago não aceita
confirmação/recusa manual (responde `409`): a situação vem do próprio gateway.
Referência visual em `design/stitch/`. Instruções para agentes de IA em `CLAUDE.md` e `.claude/skills/`.

### MCP do Google Stitch (Claude Code)

O `.mcp.json` declara o servidor `stitch` lendo a chave da variável `STITCH_API_KEY` (a chave **não** vai para o Git):

```bash
export STITCH_API_KEY='sua-chave-do-stitch'
claude            # na raiz do projeto; aprove o servidor "stitch" e confira com /mcp
```

## Produção no PC

A loja de produção roda no próprio PC com o `deploy/docker-compose.prod.yml` (projeto `gambito-prod`:
Nginx, backend, PostgreSQL, Keycloak, RabbitMQ, Garage e MailHog) e é publicada na internet pelo **Tailscale Funnel**.
Em produção o Flyway aplica as migrations e o Hibernate só valida o esquema.

| Tarefa | Comando (em `deploy/`) |
|---|---|
| Primeira configuração (gera o `deploy/.env`) | `./scripts/setup-vps.sh` |
| Ligar tudo com o PC recém-ligado: Docker Desktop, `compose up -d`, espera os serviços ficarem saudáveis e liga o Funnel | `./scripts/subir.sh` |
| Tirar do ar sem perder dados: desliga o Funnel e faz `docker compose stop` (nunca `down -v`) | `./scripts/parar.sh` |
| Backup do banco | `./scripts/backup-db.sh` |

As variáveis de produção ficam em `deploy/.env` (fora do Git), a partir de
[`deploy/.env.example`](deploy/.env.example). As do Pix são `PIX_GATEWAY`, `PIX_VALOR_DEMO`,
`MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET`; o `subir.sh` recusa subir se as chaves `MP_*` não existirem no
`.env` (vazias valem: Pix simulado). O webhook do Mercado Pago fica em `${PUBLIC_URL}/api/webhooks/mercadopago`
e exige `PUBLIC_URL` com https.

Guia completo (recursos do PC, primeiro login, e-mail, Google, backup, Funnel, Pix com credenciais de teste e
de produção, estorno real): [`docs/DEPLOY_VPS_LOCAL.md`](docs/DEPLOY_VPS_LOCAL.md).

## Testes

- **Backend:** `cd backend && ./mvnw test`. Usam H2 e um storage mockado, sem Docker, Garage nem Keycloak;
  no perfil `%test` o Pix usa o gateway simulado, o RabbitMQ é trocado por um conector em memória e os jobs
  agendados (expiração, outbox, reconciliações) ficam desligados.
- **Frontend:** `cd frontend && npm test` (`ng test`).

## API

Swagger em `http://localhost:8080/q/swagger-ui` no dev. Todos os paths seguem kebab-case, com separação clara
entre catálogo público (`/cliente`), contexto do cliente autenticado (`/me`) e administração (`/admin`).

O login não é feito por endpoint REST da aplicação. A autenticação é delegada ao Keycloak, e o aplicativo
consome o JWT para identificar o usuário logado. Não existem endpoints `/auth/login` ou `/auth/register`.

### Admin

Usar role `ADMIN`.

- `/admin/fabricante`
- `/admin/material`
- `/admin/peca`
- `/admin/kit-peca`
- `/admin/tabuleiro`
- `/admin/jogo-xadrez`
- `/admin/relogio`
- `/admin/usuarios` (lista e sincroniza com o Keycloak; `POST /{identificador}/promover` e `/remover` dão ou tiram a role `ADMIN`)
- `/admin/cupom`
- `/admin/pedidos`
- `/admin/pagamentos` e `/admin/pagamentos/{id}`
- `/admin/pagamentos/pedidos/{pedidoId}/simular-confirmar`, `simular-recusar`, `simular-envio` e `simular-entrega`
  (confirmar e recusar só valem para pagamentos simulados)
- `/admin/pagamentos/pedidos/{pedidoId}/simular-estornar`: apesar do nome, num Pix do Mercado Pago faz o
  reembolso real (`204` estornado, `202` reembolso em processamento; o webhook conclui)
- `/admin/enderecos`
- `/admin/lista-desejos`
- `/admin/avaliacoes` (moderação, ver [Avaliações](backend/README.md#avaliações-de-produtos))
- `/admin/armazenamento/reconciliar` (limpeza do bucket)
- `/admin/{recurso}/{id}/imagens` (ver [Imagens](#imagens-s3garage))

### Cliente autenticado

Usar role `CLIENTE`.

- `/me` e `/me/foto` (`PUT` envia, `DELETE` remove a foto de perfil)
- `/me/perfil`
- `/me/pedidos`
- `/me/pedidos/previa` (`POST`: totais e pendências do checkout, sem gravar nada)
- `/me/pedidos/{id}`
- `/me/pedidos/{id}/cancelar` (aguardando pagamento: cancela; pago: estorna o pagamento)
- `/me/pedidos/{idPedido}/pagamento` (`GET` consulta, `POST` paga com `PIX`, `BOLETO`, `CARTAO_CREDITO` ou `CARTAO_DEBITO`)
- `/me/pedidos/{idPedido}/pagamento/pagamentos` (lista os pagamentos do usuário; o `{idPedido}` não filtra)
- `/me/cupons/validar` (`POST`: valida o cupom para o carrinho, sem gravar nada)
- `/me/enderecos` e `/me/enderecos/{id}`
- `/me/lista-desejos` e `/me/lista-desejos/{jogoId}`
- `/me/avaliacoes` (ver [Avaliações](backend/README.md#avaliações-de-produtos))
- `/ceps/{cep}` (consulta ViaCEP; roles `CLIENTE` ou `ADMIN`)

### Catálogo público

- `/cliente/fabricante`
- `/cliente/kit-peca`
- `/cliente/jogo-xadrez`
- `/cliente/jogo-xadrez/{id}/avaliacoes` e `/cliente/jogo-xadrez/{id}/avaliacoes/resumo`
- `/cliente/tabuleiro`
- `/cliente/relogio`
- `/cliente/peca`
- `/cliente/material`
- `/cliente/estado` e `/cliente/estado/{id}`
- `/cliente/cidade/{id}`, `/cliente/cidade/codigo-ibge/{codigoIbge}` e `/cliente/cidade/estado/{estadoId}`
- `/imagens/{id}` (ver [Imagens](#imagens-s3garage))

### Enums

- `/cliente/cor`
- `/cliente/tipo-peca`
- `/cliente/mecanismo`
- `/cliente/modo-tempo`

### Webhook

- `POST /webhooks/mercadopago`: público, mas só aceita notificações com `x-signature` válida
  (`MP_WEBHOOK_SECRET`, tolerância de 5 minutos); caso contrário responde `401`. Trata só o tópico `payment`
  e sempre consulta o status no Mercado Pago em vez de confiar no corpo. Em produção fica em
  `${PUBLIC_URL}/api/webhooks/mercadopago` (o Nginx tira o `/api`). Além do webhook, um job consulta os Pix
  pendentes a cada 2 minutos (`app.pix.reconciliacao.interval`).

### Ambiente, migrations e erros

- Banco em desenvolvimento: PostgreSQL configurado em `backend/src/main/resources/application.properties`.
- Banco em testes: H2 em memória configurado em `backend/src/test/resources/application.properties`.
- Migrations (Flyway, só em produção): ver [`backend/README.md`](backend/README.md#migrations-flyway).
- Erros seguem Problem Details (`application/problem+json`): Bean Validation `422`, não encontrado `404`,
  regra de permissão de negócio `403`. Detalhes em [`backend/RFC7807.md`](backend/RFC7807.md).
- Pedidos em `AGUARDANDO_PAGAMENTO` são cancelados após 72 horas (job a cada 15 minutos).

## Imagens (S3/Garage)

Os bytes ficam no bucket `gambito-imagens` (Garage local) e os metadados na tabela `imagem`. Toda imagem
enviada é validada pelo conteúdo (JPG, PNG ou WebP), tem a orientação EXIF aplicada, é reduzida até
1200×1200 e convertida para **WebP**. O bucket nunca é exposto: o conteúdo é servido pela API. No front,
o admin e o cliente pré-visualizam e recortam a imagem antes de enviar.

Rotas do admin (role `ADMIN`), onde `{recurso}` é `tabuleiro`, `kit-peca`, `relogio` ou `jogo-xadrez`:

| Método | Rota | Resultado |
|---|---|---|
| `POST` | `/admin/{recurso}/{id}/imagens` | multipart, campo `arquivo`, 1 imagem → `201` + `ImagemResponseDTO` |
| `GET` | `/admin/{recurso}/{id}/imagens` | imagens ativas, na ordem |
| `PATCH` | `/admin/{recurso}/{id}/imagens/{imagemId}/principal` | define a principal → `200` |
| `DELETE` | `/admin/{recurso}/{id}/imagens/{imagemId}` | exclui → `204` (se era a principal, a próxima assume) |

Rota pública (sem token): `GET /imagens/{id}` devolve `image/webp` com cache longo (`max-age` de 1 ano,
`immutable`). Com `?download=true`, vem como anexo com nome legível (ex.: `foto-do-tabuleiro-1.webp`).

Regras: a primeira imagem do dono vira principal; máximo de **5 imagens ativas** por dono (`409`); original
até **20 MB** (`413`) e **8000×8000 px** (`400`); formato fora de JPG/PNG/WebP (`415`); WebP final até
**5 MB** (`400`). Dono ou imagem inexistente, ou imagem de outro dono, devolve `404`. No bucket, a chave é
`tabuleiros/`, `kits/`, `relogios/` ou `conjuntos/` + `{id}/{uuid}.webp`.

### Limpeza do armazenamento

"Arquivo solto" é um objeto do bucket cuja chave **não existe** na tabela `imagem` (imagem desativada
continua tendo registro e nunca é apagada). Isso acontece porque o banco de dev é `drop-and-create` e
quando o Garage falha no meio de uma operação. A mesma reconciliação roda em três situações:

- **Job diário** (`quarkus-scheduler`): `app.s3.reconciliacao.cron` (padrão `0 0 3 * * ?`, todo dia às 3h;
  `off` no `%test`). Ignora objetos mais novos que `app.s3.reconciliacao.idade-minima` (padrão `24h`), para não
  apagar upload em andamento, e apaga no máximo `app.s3.reconciliacao.max-por-execucao` (padrão `500`) por vez.
- **Ao iniciar, só no dev**: com `app.s3.limpar-ao-iniciar=true` (só no `%dev`) **e** `LaunchMode` DEVELOPMENT,
  roda com idade mínima zero logo depois do `import.sql`. Não esvazia o bucket: apaga só o que não tem registro.
  Se o Garage estiver fora do ar, registra um aviso e a aplicação sobe normalmente.
- **Manual (ADMIN)**: `POST /admin/armazenamento/reconciliar` usa a idade padrão (24h);
  `?idadeMinimaMinutos=0` considera também os recentes.

Todas devolvem/logam `{ verificados, ignorados, apagados }` (objetos listados, soltos que ficaram e soltos apagados).

**Backup manual do bucket** (na raiz do repo; copia para `backup-garage/`, que está no `.gitignore`):

```bash
( set -a; . backend/.env; set +a
  export AWS_ACCESS_KEY_ID="$S3_ACCESS_KEY" AWS_SECRET_ACCESS_KEY="$S3_SECRET_KEY"
  mkdir -p backup-garage
  docker run --rm --network host --user "$(id -u):$(id -g)" -e HOME=/tmp \
    -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION=garage \
    -v "$PWD/backup-garage:/backup" amazon/aws-cli \
    --endpoint-url http://localhost:3900 s3 sync s3://gambito-imagens /backup/gambito-imagens )
```

## Referência do Quarkus

O backend usa Quarkus (<https://quarkus.io/>). Comandos padrão, rodados em `backend/`:

- Dev mode com live coding: `./mvnw quarkus:dev` (Dev UI em <http://localhost:8080/q/dev/>).
- Empacotar: `./mvnw package` gera `target/quarkus-app/quarkus-run.jar` (as dependências ficam em
  `target/quarkus-app/lib/`); rode com `java -jar target/quarkus-app/quarkus-run.jar`.
- Über-jar: `./mvnw package -Dquarkus.package.jar.type=uber-jar` e `java -jar target/*-runner.jar`.
- Executável nativo: `./mvnw package -Dnative` (ou `-Dnative -Dquarkus.native.container-build=true` sem
  GraalVM), depois `./target/xadrez_e_comerce-1.0.0-SNAPSHOT-runner`. Ver <https://quarkus.io/guides/maven-tooling>.

Guias das extensões principais: [REST](https://quarkus.io/guides/rest),
[SmallRye OpenAPI](https://quarkus.io/guides/openapi-swaggerui),
[REST Jackson](https://quarkus.io/guides/rest#json-serialisation),
[Hibernate ORM com Panache](https://quarkus.io/guides/hibernate-orm-panache),
[datasource PostgreSQL](https://quarkus.io/guides/datasource).
