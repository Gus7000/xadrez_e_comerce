# ♟️ Gambito Store - E-commerce de Xadrez

Projeto Criado na Aula da Faculdade

Agora o main está sendo usado pro projeto e a branch aula é os codigo feitos em aula para apoio.

This project uses Quarkus, the Supersonic Subatomic Java Framework.

Antes de rodar a aplicação, inicie MailHog e Keycloak em Docker e crie um novo realm chamado xadrez-e-comerce e importe o `realm-export.json` no Keycloak.cole o secret da api backend-api nas proprietis do codigo
## 🚀 Subindo o ambiente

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
e crie os usuários/roles e o client `frontend-app` como descrito na seção **Painel administrativo (Angular)**, mais abaixo.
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

**E-mails de pedido.** O backend grava cada evento na Outbox na mesma transação que altera o pedido;
um job publica os eventos no RabbitMQ e um consumidor envia os e-mails pelo SMTP. São notificados:
pedido criado, pagamento aprovado ou recusado, pedido enviado e entregue. O pagamento continua
simulado pelas ações existentes; só as notificações são assíncronas.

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
cd frontend && npm install && npx ng serve   # http://localhost:4200/admin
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

**Testes:** `cd backend && ./mvnw test`. Eles usam H2 e um storage mockado, sem Docker, Garage nem Keycloak.

## 🛠️ Como Rodar a Infraestrutura (Docker)

Para que o e-commerce funcione corretamente, suba os serviços de autenticação (Keycloak), mensageria
(RabbitMQ) e testes de e-mail (MailHog). O passo a passo principal está na seção "Subindo o ambiente".

Certifique-se de ter o **Docker** instalado e rode os comandos abaixo no seu terminal:

### 1. Servidor de Autenticação (Keycloak)
Este comando sobe o Keycloak na porta `8180` (para não conflitar com a porta padrão do Quarkus), define o usuário/senha do administrador e ativa os recursos de gerenciamento de perfil que usamos no projeto.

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

If you want to learn more about Quarkus, please visit its website: <https://quarkus.io/>.

## Running the application in dev mode

You can run your application in dev mode that enables live coding using:

```shell script
./mvnw quarkus:dev
```

> **_NOTE:_**  Quarkus now ships with a Dev UI, which is available in dev mode only at <http://localhost:8080/q/dev/>.

## Packaging and running the application

The application can be packaged using:

```shell script
./mvnw package
```

It produces the `quarkus-run.jar` file in the `target/quarkus-app/` directory.
Be aware that it’s not an _über-jar_ as the dependencies are copied into the `target/quarkus-app/lib/` directory.

The application is now runnable using `java -jar target/quarkus-app/quarkus-run.jar`.

If you want to build an _über-jar_, execute the following command:

```shell script
./mvnw package -Dquarkus.package.jar.type=uber-jar
```

The application, packaged as an _über-jar_, is now runnable using `java -jar target/*-runner.jar`.

## Creating a native executable

You can create a native executable using:

```shell script
./mvnw package -Dnative
```

Or, if you don't have GraalVM installed, you can run the native executable build in a container using:

```shell script
./mvnw package -Dnative -Dquarkus.native.container-build=true
```

You can then execute your native executable with: `./target/xadrez_e_comerce-1.0.0-SNAPSHOT-runner`

If you want to learn more about building native executables, please consult <https://quarkus.io/guides/maven-tooling>.

## Related Guides

- REST ([guide](https://quarkus.io/guides/rest)): A Jakarta REST implementation utilizing build time processing and Vert.x. This extension is not compatible with the quarkus-resteasy extension, or any of the extensions that depend on it.
- SmallRye OpenAPI ([guide](https://quarkus.io/guides/openapi-swaggerui)): Document your REST APIs with OpenAPI - comes with Swagger UI
- REST Jackson ([guide](https://quarkus.io/guides/rest#json-serialisation)): Jackson serialization support for Quarkus REST. This extension is not compatible with the quarkus-resteasy extension, or any of the extensions that depend on it
- Hibernate ORM with Panache ([guide](https://quarkus.io/guides/hibernate-orm-panache)): Simplify your persistence code for Hibernate ORM via the active record or the repository pattern
- JDBC Driver - PostgreSQL ([guide](https://quarkus.io/guides/datasource)): Connect to the PostgreSQL database via JDBC

## Provided Code

### Hibernate ORM

Create your first JPA entity

[Related guide section...](https://quarkus.io/guides/hibernate-orm)


[Related Hibernate with Panache section...](https://quarkus.io/guides/hibernate-orm-panache)


### REST

Easily start your REST Web Services

[Related guide section...](https://quarkus.io/guides/getting-started-reactive#reactive-jax-rs-resources)

## Atualizacoes do projeto

### Mapa atual dos resources

Todos os paths seguem kebab-case, com separação clara entre catálogo público, contexto do cliente autenticado (`/me`) e administração (`/admin`).

O login não é feito por endpoint REST da aplicação. A autenticação é delegada ao Keycloak, e o aplicativo consome o JWT para identificar o usuário logado.

#### Admin

Usar role `ADMIN`.

- `/admin/fabricante`
- `/admin/material`
- `/admin/peca`
- `/admin/kit-peca`
- `/admin/tabuleiro`
- `/admin/jogo-xadrez`
- `/admin/relogio`
- `/admin/usuarios`
- `/admin/cupom`
- `/admin/pedidos`
- `/admin/pagamentos/{id}`
- `/admin/utilizadores/{utilizadorId}/enderecos`
- `/admin/lista-desejos`
- `/admin/armazenamento/reconciliar` (limpeza do bucket)

#### Cliente autenticado

Usar role `CLIENTE`.

- `/me`
- `/me/historico`
- `/me/pedidos`
- `/me/pedidos/{id}`
- `/me/pedidos/{id}/cancelar`
- `/me/pedidos/{idPedido}/pagamento`
- `/me/pagamentos`
- `/me/enderecos`
- `/me/enderecos/{id}`
 - `/me/lista-desejos`
 - `/me/lista-desejos/{jogoId}`
 - `/me/perfil`

#### Catálogo público

 - `/cliente/fabricante`
 - `/cliente/kit-peca`
 - `/cliente/jogo-xadrez`
 - `/cliente/tabuleiro`
 - `/cliente/relogio`
 - `/cliente/peca`
 - `/cliente/material`

#### Autenticação

Autenticação externa via Keycloak. Não existem endpoints `/auth/login` ou `/auth/register` dentro da API.



### Endpoints de consulta de enums

- `/cliente/cor`
- `/cliente/tipo-peca`
- `/cliente/mecanismo`
- `/cliente/modo-tempo`

### Informacoes de ambiente

- Banco em desenvolvimento: PostgreSQL configurado em `src/main/resources/application.properties`
- Banco em testes: H2 em memoria configurado em `src/test/resources/application.properties`

### Padrao de erros da API

- O projeto usa Problem Details for HTTP APIs com `application/problem+json`
- Validacao de Bean Validation retorna status `422`
- Recurso nao encontrado retorna status `404`
- Detalhes completos em `RFC7807.md`

### Imagens (S3/Garage)

Os bytes ficam no bucket `gambito-imagens` (Garage local) e os metadados na tabela `imagem`. Toda imagem
enviada é validada pelo conteúdo (JPG, PNG ou WebP), tem a orientação EXIF aplicada, é reduzida até
1200×1200 e convertida para **WebP**. O bucket nunca é exposto: o conteúdo é servido pela API.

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

## 🛡️ Painel administrativo (Angular)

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
Pedidos (kanban + pagamento simulado), Cupons, Usuários e Cadastros auxiliares (fabricantes, materiais, enums).
Referência visual em `design/stitch/`. Instruções para agentes de IA em `CLAUDE.md` e `.claude/skills/`.

### MCP do Google Stitch (Claude Code)
O `.mcp.json` declara o servidor `stitch` lendo a chave da variável `STITCH_API_KEY` (a chave **não** vai para o Git):
```bash
export STITCH_API_KEY='sua-chave-do-stitch'
claude            # na raiz do projeto; aprove o servidor "stitch" e confira com /mcp
```
