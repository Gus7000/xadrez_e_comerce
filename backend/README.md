# ♟️ Gambito Store - E-commerce de Xadrez

Projeto Criado na Aula da Faculdade

Agora o main está sendo usado pro projeto e a branch aula é os codigo feitos em aula para apoio.

This project uses Quarkus, the Supersonic Subatomic Java Framework.

Antes de rodar a aplicação, inicie Keycloak, RabbitMQ e MailHog conforme o `README.md` da raiz.
O SMTP do backend é configurado separadamente do SMTP do Keycloak; use variáveis de ambiente no
`backend/.env` e não versione credenciais.
## 🛠️ Como Rodar a Infraestrutura (Docker)

Para que o e-commerce funcione corretamente, suba Keycloak, RabbitMQ e MailHog conforme as
instruções do `README.md` da raiz.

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

O tema `gambito-login` é selecionado no `realm-export.json` e montado no Keycloak pelo Compose.
Para um realm já existente, selecione-o em Realm settings → Themes → Login theme e Email theme. O e-mail
de redefinição mantém o template padrão do Keycloak e usa mensagens em português. O provedor Google já está
no realm; configure suas credenciais diretamente no Keycloak e confirme no Google a URI de redirecionamento
exibida pelo provedor. Não armazene client secrets no repositório.

O fluxo do realm solicita OTP somente para usuários com a role `ADMIN`, inclusive após login pelo Google.
No primeiro login administrativo, o Keycloak exige o cadastro de um autenticador TOTP; depois, solicita
o código em cada novo login. Em realms já existentes, importar o JSON novamente não atualiza a configuração:
é necessário aplicar os fluxos `Gambito Browser` e `Gambito Post Broker OTP` e selecionar o tema `gambito-login`.
Se o usuário já tinha uma sessão SSO ativa ao receber `ADMIN`, encerre essa sessão antes do próximo login.

> **Depois de importar o `realm-export.json`, regenere o secret do client `backend-api`.**
> O export guarda o secret mascarado (`**********`), então o valor antigo não vale no realm importado.
> No console do Keycloak: Clients → `backend-api` → Credentials → *Regenerate*, e copie o novo valor
> para `KEYCLOAK_API_SECRET` no `backend/.env` (nunca no repositório). Reinicie o backend.
> Sem isso o login funciona, mas o backend não consegue usar a API admin do Keycloak e
> `PUT /me/perfil` responde **502** ("Não foi possível atualizar seu perfil agora").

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
- `/admin/avaliacoes` (moderação, ver [Avaliações](#avaliações-de-produtos))

#### Cliente autenticado

Usar role `CLIENTE`.

- `/me`
- `/me/historico`
- `/me/pedidos`
- `/me/pedidos/previa` (POST: totais e pendências do checkout, sem gravar nada)
- `/me/cupons/validar` (POST: valida o cupom para o carrinho, sem gravar nada)
- `/me/pedidos/{id}`
- `/me/pedidos/{id}/cancelar`
- `/me/pedidos/{idPedido}/pagamento`
- `/me/pagamentos`
- `/me/enderecos`
- `/me/enderecos/{id}`
 - `/me/lista-desejos`
 - `/me/lista-desejos/{jogoId}`
 - `/me/perfil`
 - `/me/avaliacoes` (ver [Avaliações](#avaliações-de-produtos))

#### Expiração de pedidos não pagos

Pedidos que permanecem em `AGUARDANDO_PAGAMENTO` são cancelados quando completam 72 horas
desde a criação. O job verifica pedidos a cada 15 minutos, devolve o estoque uma única vez e
não renova o prazo quando o cliente tenta pagar novamente. Tentativas e confirmações após o
limite são rejeitadas; em testes, o agendamento fica desativado
(`%test.app.pedidos.expiracao.interval=off`).

#### Catálogo público

 - `/cliente/fabricante`
 - `/cliente/kit-peca`
 - `/cliente/jogo-xadrez`
 - `/cliente/tabuleiro`
 - `/cliente/relogio`
 - `/cliente/peca`
 - `/cliente/material`
 - `/cliente/jogo-xadrez/{id}/avaliacoes` e `/cliente/jogo-xadrez/{id}/avaliacoes/resumo`

#### Avaliações de produtos

Nota inteira de 1 a 5 e comentário opcional (até 1000 caracteres; espaços das pontas removidos,
vazio vira `null`). **Só avalia quem recebeu**: o usuário precisa de um pedido `ENTREGUE` com o
conjunto. Uma avaliação por usuário e conjunto (constraint `uk_avaliacao_usuario_jogo`). Publicação
imediata; o ADMIN modera removendo.

| Método e rota | Papel | Resposta |
|---|---|---|
| `GET /cliente/jogo-xadrez/{id}/avaliacoes?page=0&pageSize=10&ordenacao=RECENTES` | público | `PageResponse<AvaliacaoResponseDTO>`; `ordenacao`: `RECENTES` (padrão), `MAIOR_NOTA`, `MENOR_NOTA`; `pageSize` de 1 a 50 |
| `GET /cliente/jogo-xadrez/{id}/avaliacoes/resumo` | público | `{ media, total, distribuicao: {"1":n,…,"5":n} }`; `media` com 1 casa, `null` sem avaliações |
| `GET /me/avaliacoes/jogo/{jogoId}` | CLIENTE | `{ podeAvaliar, avaliacao \| null }` (`podeAvaliar` = tem pedido ENTREGUE do conjunto) |
| `POST /me/avaliacoes` `{ jogoId, nota, comentario }` | CLIENTE | 201 + `AvaliacaoResponseDTO` |
| `PUT /me/avaliacoes/{id}` `{ nota, comentario }` | CLIENTE | 200 + `AvaliacaoResponseDTO` |
| `DELETE /me/avaliacoes/{id}` | CLIENTE | 204 |
| `GET /admin/avaliacoes?page&pageSize&jogoId&nota` | ADMIN | `PageResponse<AvaliacaoAdminResponseDTO>`, mais recentes primeiro |
| `DELETE /admin/avaliacoes/{id}` | ADMIN | 204 |

`AvaliacaoResponseDTO`: `id, nota, comentario, autor, dataCadastro, dataAtualizacao`. O `autor` é
"Primeiro nome + inicial do último sobrenome" ("Ana S."), ou "Cliente" se o nome estiver vazio ou for
um e-mail; a listagem pública **nunca** traz e-mail, CPF ou id do usuário. A versão do admin traz
também `jogoId`, `jogoNome`, `usuarioNome` e `usuarioEmail`.

Erros (Problem Details): **403** "Só quem recebeu este produto pode avaliá-lo." (sem pedido
entregue); **409** segunda avaliação do mesmo conjunto; **422** nota ausente, fora de 1 a 5 ou com
casas decimais (`4.5`), ou comentário acima de 1000 caracteres; **404** conjunto inexistente ou
avaliação que não é do usuário (editar/excluir a de outro responde 404); **400** `ordenacao`,
`page`/`pageSize` ou filtro `nota` inválidos.

O catálogo (`GET /cliente/jogo-xadrez`, `/{id}` e `/find/*`) traz `mediaAvaliacoes` (1 casa, ou
`null`) e `totalAvaliacoes` em cada conjunto, calculados numa única consulta agregada para a lista.

Produto e usuário: um conjunto já vendido não pode ser excluído (409, regra existente; para tirá-lo
da loja zera-se o estoque), então avaliações nunca ficam órfãs e continuam visíveis enquanto o
conjunto aparece na loja. Ao excluir um usuário, as avaliações dele saem na mesma transação.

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

### Migrations (Flyway)

- Ficam em `src/main/resources/db/migration` (`V1.0.1` estados e cidades, `V1.0.2` outbox de e-mail,
  `V1.0.3` avaliações). Só rodam no perfil de produção (`%prod.quarkus.flyway.migrate-at-start=true`,
  `baseline-on-migrate` com `baseline-version=0`). No dev o Hibernate recria o esquema
  (`drop-and-create`) e nos testes o Flyway fica desligado (H2).
- Em produção o Hibernate **não** cria tabelas (`generation=none`): toda entidade nova precisa de uma
  migration que bata exatamente com o mapeamento JPA.
- **Dependência pendente (tarefa de deploy):** ainda não existe migration do esquema inicial. As
  tabelas-base (`jogo_xadrez`, `usuario`, `estado` etc.) hoje só são criadas pelo Hibernate. A `V1.0.1`
  insere em `estado`/`cidade` e a `V1.0.3` cria FKs para `jogo_xadrez` e `usuario`; num banco de produção
  **limpo** elas falham até existir essa migration inicial (que deve vir antes delas).
- **Dependência pendente (tarefa de deploy):** o `pom.xml` tem `quarkus-flyway`, mas não
  `org.flywaydb:flyway-database-postgresql`, que o Flyway 10+ exige para PostgreSQL.
- A `V1.0.3` foi conferida num banco descartável do PostgreSQL 16 local: tabelas-base criadas pelo
  Hibernate, migrations aplicadas pelo Flyway com a configuração de produção, `hbm2ddl=validate` sem
  erros e a estrutura (colunas, PK, unique, check, FKs e índice) idêntica à que o Hibernate gera.

### Padrao de erros da API

- O projeto usa Problem Details for HTTP APIs com `application/problem+json`
- Validacao de Bean Validation retorna status `422`
- Recurso nao encontrado retorna status `404`
- Regra de permissão de negócio (ex.: avaliar sem ter recebido o produto) retorna `403`
- Detalhes completos em `RFC7807.md`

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
