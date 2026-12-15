# ♟️ Gambito Store - Backend (Quarkus)

Backend da Gambito Store. Visão geral, funcionalidades, passo a passo do ambiente de desenvolvimento,
produção, testes, mapa completo das rotas e imagens estão no [`README.md` da raiz](../README.md).
Este arquivo guarda só o que é específico do backend.

Antes de rodar a aplicação, inicie Keycloak, RabbitMQ e MailHog conforme o `README.md` da raiz.
O SMTP do backend é configurado separadamente do SMTP do Keycloak; use variáveis de ambiente no
`backend/.env` e não versione credenciais.

## Índice

- [Keycloak: tema, Google e OTP](#keycloak-tema-google-e-otp)
- [Pagamentos](#pagamentos)
- [Expiração de pedidos não pagos](#expiração-de-pedidos-não-pagos)
- [Avaliações de produtos](#avaliações-de-produtos)
- [Ambiente](#ambiente)
- [Migrations (Flyway)](#migrations-flyway)
- [Padrão de erros da API](#padrão-de-erros-da-api)

## Keycloak: tema, Google e OTP

Os comandos `docker run` do Keycloak e do MailHog estão no README da raiz, em
[Infraestrutura avulsa (Docker)](../README.md#infraestrutura-avulsa-docker).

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

## Pagamentos

`POST /me/pedidos/{idPedido}/pagamento` recebe `tipo` = `PIX`, `BOLETO`, `CARTAO_CREDITO` ou `CARTAO_DEBITO`.
Cartões e boleto são simulados (`gateway = SIMULADO`). O Pix usa o gateway escolhido em `app.pix.gateway`
(`PIX_GATEWAY`): `simulado` (padrão; dev e testes) ou `mercadopago`, que cria a cobrança na API de Payments
do Mercado Pago e grava `identificadorTransacao` (id no Mercado Pago), `pixCopiaCola`, `pixQrBase64`,
`pixExpiraEm` (30 minutos, `app.pix.expiracao`) e `valorCobrado`. Com `PIX_VALOR_DEMO` o Pix cobra esse valor
fixo em vez do total. Com `mercadopago` e `MP_ACCESS_TOKEN` vazio, o backend não sobe.

- **Webhook** `POST /webhooks/mercadopago`: valida a `x-signature` com `MP_WEBHOOK_SECRET` (tolerância de 5
  minutos; inválida → `401`) e então consulta o pagamento no Mercado Pago; o status vem sempre da consulta,
  nunca do corpo do webhook. Falha na consulta → `503`, para o Mercado Pago reenviar.
- **Reconciliação**: `ReconciliacaoPixJob` consulta os Pix pendentes a cada `app.pix.reconciliacao.interval`
  (2 minutos; `off` nos testes).
- **Estorno**: `POST /admin/pagamentos/pedidos/{pedidoId}/simular-estornar` (ou o cliente cancelando um pedido
  `PAGO`). Num Pix do Mercado Pago o reembolso é real: `204` estornado, `202` em processamento (o webhook
  conclui), `422`/`502` em Problem Details para recusa ou indisponibilidade do gateway. Pedido e pagamento
  ficam `ESTORNADO`; o estoque só volta se o pedido ainda não tinha sido enviado.
- `simular-confirmar` e `simular-recusar` respondem `409` para Pix do Mercado Pago.

Variáveis e passo a passo das credenciais: [`deploy/.env.example`](../deploy/.env.example) e seção 14 de
[`docs/DEPLOY_VPS_LOCAL.md`](../docs/DEPLOY_VPS_LOCAL.md).

## Expiração de pedidos não pagos

Pedidos que permanecem em `AGUARDANDO_PAGAMENTO` são cancelados quando completam 72 horas
desde a criação. O job verifica pedidos a cada 15 minutos, devolve o estoque uma única vez e
não renova o prazo quando o cliente tenta pagar novamente. Tentativas e confirmações após o
limite são rejeitadas; em testes, o agendamento fica desativado
(`%test.app.pedidos.expiracao.interval=off`).

## Avaliações de produtos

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

## Ambiente

- Banco em desenvolvimento: PostgreSQL configurado em `src/main/resources/application.properties`
- Banco em testes: H2 em memória configurado em `src/test/resources/application.properties`
- Comandos padrão do Quarkus (dev mode, empacotar, nativo): [Referência do Quarkus](../README.md#referência-do-quarkus)

## Migrations (Flyway)

- Ficam em `src/main/resources/db/migration`: `V1.0.0` esquema inicial (tabelas-base, gerado do
  mapeamento JPA), `V1.0.1` estados e cidades, `V1.0.2` outbox de e-mail, `V1.0.3` avaliações, `V1.0.4` colunas do Pix
  real (`gateway`, `valor_cobrado`, `pix_copia_cola`, `pix_qr_base64`, `pix_expira_em`).
  O catálogo de demonstração fica separado em `db/seed/V1.0.3.1__catalogo_demonstracao.sql` (mesmo
  conteúdo do `import.sql`), e só insere com `APP_SEED_DEMO=true` no primeiro start de um banco novo.
- Só rodam no perfil de produção (`%prod.quarkus.flyway.migrate-at-start=true`, locations
  `db/migration,db/seed`), e o Hibernate em produção só **valida** o esquema (`generation=validate`).
  No dev o Hibernate recria o esquema (`drop-and-create` + `import.sql`) e o
  `%dev.quarkus.flyway.baseline-version=1.0.0` faz o Flyway pular a `V1.0.0`; nos testes o Flyway
  fica desligado (H2).
- Toda entidade nova precisa de uma migration que bata exatamente com o mapeamento JPA. Ao mudar o
  `import.sql`, atualize também o seed.
- O `pom.xml` tem `org.flywaydb:flyway-database-postgresql` (exigido pelo Flyway 10+) e
  `quarkus-smallrye-health` (`/q/health/ready`, usado no deploy).
- Antes da `V1.0.4`, conferido num PostgreSQL 18 limpo: as 5 migrations da época (contando o seed)
  aplicavam sem erro e o Hibernate em `validate` aceitava o esquema. Deploy: `docs/DEPLOY_VPS_LOCAL.md`.

## Padrão de erros da API

- O projeto usa Problem Details for HTTP APIs com `application/problem+json`
- Validação de Bean Validation retorna status `422`
- Recurso não encontrado retorna status `404`
- Regra de permissão de negócio (ex.: avaliar sem ter recebido o produto) retorna `403`
- Detalhes completos em [`RFC7807.md`](RFC7807.md)
