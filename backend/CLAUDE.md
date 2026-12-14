# Gambito Store — instruções para o agente

E-commerce de **jogos de xadrez** (UNITINS · Tópicos em Programação II). Dupla: Gustavo e João.

## Regras de trabalho
- Branch de trabalho: **`feature/melhorias`**. Não fazer commit nem merge na `main`.
- Não versionar secrets (client secret do Keycloak, API key do Stitch). Usar variáveis de ambiente.
- Não alterar a versão do Java no `pom.xml` (alvo: Java 25).
- Responder e comentar código em **pt-BR**.

## Stack
- Backend: Java 25, Quarkus 3.39, Hibernate ORM + Panache, PostgreSQL 16, Flyway, Keycloak 25.0.2 (dev em :8180; produção atrás do Nginx em `/auth`; realm `xadrez-e-comerce`, client `backend-api`, roles `ADMIN` e `CLIENTE`).
- Frontend (`frontend/`): Angular 22 **standalone e zoneless**, Angular Material 3, Node 24.19.0.
- Deploy de produção (Docker Compose com Nginx, Keycloak, Postgres, Garage e RabbitMQ): ver `docs/DEPLOY_VPS_LOCAL.md` e a pasta `deploy/`.

## Regra de negócio central
- O cliente só compra **Conjunto** (`JogoXadrez`) completo: kit de peças + tabuleiro + relógio **opcional**.
- Kit de peças, peça, tabuleiro e relógio são **componentes**: não são vendidos separadamente.
- Estoque é informado manualmente pelo admin (`estoqueDisponivel`).
- Pagamentos: cartão e boleto **simulados**; o Pix usa o gateway configurado (`PIX_GATEWAY`: `simulado` por padrão, ou `mercadopago` real — ver `docs/DEPLOY_VPS_LOCAL.md`, seção 14).

## Arquitetura backend
- `resource` → `service` (interface + `Impl`) → `repository` (`PanacheRepository`) → `model`.
- DTOs são `record` em `DTO/`; nunca devolver entidade pela API; mappers estáticos em `mapper/`.
- Bean Validation nos DTOs; erros no formato RFC 7807 (`detail` + `errors[{field, message}]`).
- Paginação no padrão do professor: `PageResponse<T>(items, page, pageSize, totalItems, totalPages)`
  com `@QueryParam("page") @DefaultValue("0")` e `@QueryParam("pageSize") @DefaultValue("10")`.
  **Todas** as listagens `GET /admin/*` devolvem `PageResponse` (peca, jogo-xadrez, kit-peca, tabuleiro,
  relogio, cupom, material, fabricante, pedidos, usuarios). Exceto pedidos, aceitam busca `?q=`
  (o `totalItems` respeita o filtro). Repository: `buscar(q)` (`PanacheQuery` com `order by id`, `.page()`)
  + `contar(q)`; service: `findAll(page, pageSize, q)` + `count(q)`. Pedidos: mais recentes primeiro.
  Usuários: paginados no Keycloak (`users().list(first, max)` / `search(q, …)` + `count`).
  As rotas `/cliente/*` e `/find/*` continuam devolvendo lista simples.
- Rotas: `/admin/*` exige `@RolesAllowed("ADMIN")`; `/me/*` exige `CLIENTE`; `/cliente/*` é leitura pública.

## Arquitetura frontend
- Área admin em `frontend/src/app/admin/` com casca `admin/layout/admin-layout` (sidebar + topbar).
- Telas dos Trabalhos 02/03 continuam em `components/peca` e `components/fabricantes` (agora dentro do painel).
- Services em `services/`, contratos em `models/admin.model.ts`, URL base em `core/api.ts`.
- **Estado de tela em `signal()`** (a aplicação é zoneless: campo comum alterado num `subscribe` não redesenha o template).
- Reactive Forms + `mat-error` por regra; erros da API vão para o campo com `apiError` (`core/http-erro.ts`).
- Listas admin com paginação **no servidor**: services têm `findPage(page, pageSize, q?)` → `PageResponse<T>`
  e `findTodos()` (página única de 1000, para KPIs, kanban e selects). As listas herdam
  `admin/shared/lista-base.ts` (page/pageSize/total/filtro em signal, busca com debounce) e usam
  `<mat-paginator [length]="total()" ... (page)="paginar($event)">` (`peca-list` e `fabricante-list` fazem o
  mesmo sem a base). Sem `mat-sort` (ordenaria só a página).
- Fluxo de controle novo do template (`@if`, `@for`, `@switch`); `inject()` nos componentes novos.
- Rotas com `loadComponent` (lazy) em `app.routes.ts`.
- Login: `keycloak-js` com o client **público** `frontend-app` (`core/keycloak.config.ts`), PKCE S256, `adminGuard` nas rotas `/admin`.
  `services/auth.service.ts` guarda/renova o token; `interceptors/auth-interceptor.ts` envia o Bearer em `/admin/`, `/me/`...
  Nunca usar o client `backend-api` (tem secret) no front.

## Design
- Referência visual: `design/stitch/` (export do Google Stitch) e o MCP `stitch` (`.mcp.json`).
- Identidade "Walnut & Paper": sidebar `#322214`, fundo `#FCF9F8`, latão `#775A19`, linhas `#D2C4BB`,
  títulos em **EB Garamond**, interface em **Hanken Grotesk**, cantos de 2–8px, sem sombras.
- Use os tokens `--gb-*` e as classes `gb-*` de `frontend/src/styles.css` antes de criar CSS novo.

## Comandos
```bash
./mvnw clean quarkus:dev          # backend em :8080
./mvnw test                       # testes do backend
cd frontend && npm install && npx ng serve   # front em :4200
npx ng build && npx ng test --watch=false     # validar o front
```
