# Handoff do front da loja (área do cliente)

Para o Gustavo, que vai levar o pagamento para uma fila (RabbitMQ). Este documento diz o que foi feito
no front do cliente, como subir tudo do zero, qual é o contrato com o backend e o que fica para você.

Branch: `feature/front-usuario`. O admin (`frontend/src/app/admin/**`), a intro 3D
(`frontend/src/app/cliente/intro/**`), a logo e o login (`auth.service`, interceptor, `adminGuard`)
**não foram alterados** (diff contra a `main`: 0 arquivos nessas pastas).

---

## 1. O que foi feito e onde mora

Tudo do cliente fica em `frontend/src/app/cliente/`. O padrão visual está em `frontend/DESIGN.md`,
com tokens `--gb-*` em `frontend/src/loja.scss` e componentes em `frontend/src/app/shared/ui/`.

| Etapa | O que | Onde |
|---|---|---|
| 0 | Padrão de design: tokens, tipografia em `rem`, telas largas (1920/2560), `gbBotao`, `gb-aviso`, `gb-estado`, `gb-faixa`, `gbRevelar`, `gbMascara` (CPF/telefone) | `DESIGN.md`, `loja.scss`, `shared/ui/` |
| 1 | Navegação: cabeçalho que fica sólido ao rolar, menu mobile, rodapé, 404, transição de página | `cliente/layout/`, `cliente/nao-encontrado.ts` |
| 2 | Catálogo: filtros na URL, busca, ordenação, "Ver mais", três aberturas (Casa/Clube/Torneio), detalhe com galeria, zoom (lightbox) e relacionados | `cliente/catalogo/` |
| 3 | Carrinho no navegador, checkout com prévia, cupom, endereço e perfil no próprio checkout, pagamento simulado, detalhe do pedido com acompanhamento (polling) | `cliente/carrinho/`, `cliente/checkout/`, `cliente/conta/`, `services/me-pedido.service.ts`, `services/carrinho.service.ts` |
| 4 | Seed com 14 conjuntos variados; fotos de produto por script; fotos editoriais; página `/creditos` | `backend/src/main/resources/import.sql`, `scripts/seed-imagens.sh`, `frontend/public/editorial/`, `cliente/catalogo/editorial.ts`, `cliente/creditos/` |
| 5 | Revisão: `gbBotao` em todos os botões, sem cor solta, acessibilidade (axe sem violações em 13 telas, fluxo de compra só com teclado) | — |

Contato da loja (e-mail/horário) num lugar só: `frontend/src/app/core/loja.config.ts` (`CONTATO_LOJA`,
**valor de exemplo**, marcado com TODO). Usado no rodapé e no detalhe do pedido recusado.

Testes: `cd frontend && npx ng test --watch=false` (115 testes) e `cd backend && ./mvnw test` (308).

---

## 2. Como rodar do zero

O passo a passo completo está no `README.md` da raiz (seção "Subindo o ambiente"). O resumo:

1. **Docker / variáveis.** `cp .env.example .env` na raiz e crie o `backend/.env` (modelo no fim do
   `.env.example`). Suba o Garage e rode `./infra/garage-init.sh`. Postgres e Keycloak:
   `docker compose --profile completo up -d postgres keycloak` (ou use os seus).
2. **Keycloak** (`http://localhost:8180`, Keycloak 25):
   - Importe o `backend/realm-export.json` (realm `xadrez-e-comerce`). O compose **não** importa
     sozinho (veja os TODOs).
   - **Regenere o secret do client `backend-api`**: Clients → backend-api → Credentials →
     *Regenerate*. O export guarda o secret mascarado (`**********`), então depois de importar o
     valor antigo não serve. Copie o novo para `KEYCLOAK_API_SECRET` no `backend/.env`.
     Sem isso, o login funciona, mas salvar nome/CPF/telefone responde **502** ("Não foi possível
     atualizar seu perfil agora"), porque o backend não consegue falar com a API admin do Keycloak.
   - Crie os usuários e confira os papéis `ADMIN` e `CLIENTE` (seção "Painel administrativo" do README).
3. **Backend:** `cd backend && ./mvnw quarkus:dev` (`:8080`). O banco é recriado a cada subida e o
   `import.sql` repõe o catálogo (14 conjuntos).
4. **Front:** `cd frontend && npm install && npx ng serve` (`:4200`).
5. **Fotos de produto** (com o backend no ar; repita a cada reinício do backend):
   ```bash
   read -rs TOKEN && export TOKEN    # access token de um usuário ADMIN
   ./scripts/seed-imagens.sh
   ```
   Idempotente, respeita o limite de 5 fotos por item e imprime um resumo. Créditos em
   `docs/CREDITOS-IMAGENS.md` e na página `/creditos` da loja.
6. **Revisar a intro:** abra `http://localhost:4200/catalogo` numa aba anônima (ela só aparece uma vez
   por sessão; a marca fica em `sessionStorage['gambito.intro.vista']`) e role. "Pular intro" e
   "reduzir movimento" do sistema também precisam funcionar.

---

## 3. Contrato com o backend

O contrato completo do checkout está em [`frontend/docs/CONTRATO-CHECKOUT.md`](../frontend/docs/CONTRATO-CHECKOUT.md).
Endpoints que o front do cliente usa:

| Método e rota | Para quê |
|---|---|
| `GET /cliente/jogo-xadrez`, `GET /cliente/jogo-xadrez/{id}` | catálogo e detalhe (com `estoqueDisponivel`, `imagemPrincipalUrl`, `galeria`, `mediaAvaliacoes`, `totalAvaliacoes`) |
| `GET /cliente/jogo-xadrez/{id}/avaliacoes?page&pageSize&ordenacao`, `GET …/avaliacoes/resumo` | lista paginada (`RECENTES`, `MAIOR_NOTA`, `MENOR_NOTA`) e resumo (média, total, quantidade por nota) |
| `GET /me/avaliacoes/jogo/{jogoId}` | `{ podeAvaliar, avaliacao }`: decide entre formulário, "Editar/Excluir" e o aviso da regra |
| `POST /me/avaliacoes`, `PUT/DELETE /me/avaliacoes/{id}` | avaliar (só quem tem pedido ENTREGUE do conjunto; 403 sem compra, 409 se já avaliou), editar e excluir a própria |
| `GET /admin/avaliacoes?page&pageSize&jogoId&nota`, `DELETE /admin/avaliacoes/{id}` | moderação (tela `/admin/avaliacoes`) |
| `GET /imagens/{id}` | foto (WebP, pública) |
| `GET /me`, `PUT /me/perfil` | perfil (CPF só com dígitos; 409 CPF de outra conta; 502 Keycloak) |
| `GET/POST /me/enderecos`, `PUT/DELETE /me/enderecos/{id}`, `GET /ceps/{cep}`, `GET /cliente/estado`, `/cliente/cidade/…` | endereços |
| `POST /me/cupons/validar` | valida cupom |
| `POST /me/pedidos/previa` | **todos os valores** (subtotal, desconto, frete, taxas, total) e as `pendencias` |
| `POST /me/pedidos` | cria o pedido (exige `enderecoId`, baixa o estoque) |
| `POST /me/pedidos/{id}/pagamento`, `GET` na mesma rota | registra e consulta o pagamento (Pix, boleto, crédito, débito) |
| `GET /me/pedidos`, `GET /me/pedidos/{id}` | lista e detalhe; o detalhe é consultado em polling |
| `POST /me/pedidos/{id}/cancelar` | cancela (sem corpo) |
| `GET /me/lista-desejos`, `POST/DELETE /me/lista-desejos/{jogoId}` | favoritos |

Erros: **422** com `errors[{field, message}]` para validação; 400/403/404/409 com a mensagem em `detail`
(o front mostra o texto da API; nas avaliações, o 403 traz "Só quem recebeu este produto pode avaliá-lo.").

**Avaliações no front:** estrelas `gb-estrelas` (`shared/ui/estrelas.ts`) no card (só com avaliações),
no topo do detalhe e na seção "Avaliações" (`cliente/catalogo/avaliacoes/`, carregada por `@defer` ao
chegar perto da seção). "Avaliar" em cada item de pedido ENTREGUE abre `/catalogo/{id}#avaliar`; o
"Entre para avaliar" volta do login com `?avaliar=1` (o OAuth não aceita fragmento no `redirect_uri`).
Os dois abrem a seção na hora e levam o foco ao formulário. Contrato completo em `backend/README.md`.

---

## 4. TODOs do Gustavo

### 4.1 Pagamento permanece simulado

O pagamento continua no fluxo simulado/manual existente: a requisição cria `PENDENTE` e as ações
administrativas simulam aprovação ou recusa. Não há gateway real nem processamento de pagamento na
fila. O front mantém o polling atual para acompanhar essas transições; não foi necessário alterar o
contrato do checkout.

### 4.2 Nova tentativa depois de pagamento recusado — implementado

Depois de uma recusa, o cliente pode tentar pagar novamente. O pedido volta para `PENDENTE`, e uma
confirmação da tentativa recusada anterior não pode aprová-lo; pagamentos ainda pendentes ou já
autorizados continuam protegidos contra duplicidade.

### 4.3 Job de expiração que devolve o estoque — implementado

Pedidos não pagos são cancelados após 72 horas (3 dias), inclusive os que tiveram pagamento recusado,
e o estoque é devolvido uma única vez. A tela informa que o prazo expirou e permite criar outro pedido,
recuperando os itens do pedido anterior no carrinho.

### 4.4 E-mails do pedido por mensageria — implementado

Pedido criado, pagamento aprovado/recusado, enviado e entregue: cada mudança grava uma mensagem na
Outbox dentro da mesma transação do pedido. Um job publica no RabbitMQ; o consumidor envia o e-mail
por SMTP. O MailHog do README serve para testes locais. Se o broker falhar, a Outbox tenta publicar
novamente; se o SMTP falhar, a mensagem é reagendada e tentada novamente. Após o envio, o payload
com e-mail e nome é removido da Outbox.

### 4.5 Contato real da loja

Trocar o valor de exemplo em `frontend/src/app/core/loja.config.ts` (`CONTATO_LOJA`). Rodapé e
detalhe do pedido usam essa constante; as redes sociais do rodapé estão como "em breve" (TODO em
`cliente/layout/rodape.ts`).

### 4.6 400 em texto simples no `POST /me/pedidos` com cadastro incompleto

Com nome/CPF/telefone faltando, o `POST /me/pedidos` responde 400 com texto simples, fora do
padrão RFC 7807 do resto da API. O front lida com isso (o checkout nem deixa finalizar: a prévia
traz a pendência "Complete nome, CPF e telefone em Minha conta." e o formulário de dados aparece no
próprio checkout), mas o ideal é devolver `application/problem+json` com o texto em `detail`.

### 4.7 docker-compose sem `--import-realm`

O serviço `keycloak` do `docker-compose.yml` roda `start-dev` sem `--import-realm` e não monta o
`backend/realm-export.json`. Hoje o realm precisa ser importado à mão. Sugestão:
`command: start-dev --import-realm` e o volume
`./backend/realm-export.json:/opt/keycloak/data/import/realm-export.json:ro`.
Mesmo assim, o secret do `backend-api` precisa ser regenerado depois (seção 2).

---

## 5. Decisões e por quê

- **Carrinho no navegador** (`localStorage`, só `{ jogoId, quantidade }`). Visitante monta o carrinho
  sem login, e nenhum preço fica guardado. Os valores sempre vêm da API na hora. Dados de pagamento
  **nunca** vão para `localStorage`, `sessionStorage`, log ou URL.
- **A prévia é a fonte dos valores.** O front não calcula subtotal, desconto, frete, taxa nem total:
  mostra o que `POST /me/pedidos/previa` devolve, e o `POST /me/pedidos` aplica as mesmas regras. Assim
  a tela e o pedido não divergem.
- **Modelo de estoque.** `estoqueDisponivel` já desconta os pedidos em aberto. A baixa é na criação do
  pedido, com UPDATE condicional (nunca negativo, sem vender a mesma unidade duas vezes). A devolução
  acontece uma vez, ao cancelar ou estornar. O front limita a quantidade ao estoque e mostra
  "Últimas N unidades" / "Esgotado".
- **422 para validação.** É o padrão do `ConstraintViolationExceptionMapper` do projeto
  (`backend/RFC7807.md`); o front leva `errors[].field` para o campo certo.
- **CPF só com dígitos** no banco. Sem isso, o mesmo CPF com e sem pontuação passaria pelo `unique`.
  O front mostra com máscara (`gbMascara="cpf"`) e envia só os dígitos.
- **Outbox de e-mails.** A atualização do pedido e o evento são persistidos na mesma transação.
  Publicação e envio são tentados novamente; pode haver duplicidade se o processo cair depois que o
  SMTP aceitar o e-mail e antes de o banco registrar o envio.
- **Fotos de produto fora do front.** Elas vêm do backend (como em produção). No dev, o script
  `scripts/seed-imagens.sh` as envia depois de cada subida. Só as fotos editoriais (ambiente) ficam em
  `frontend/public/editorial/`, com crédito visível e em `/creditos`.
