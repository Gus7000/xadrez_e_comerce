---
name: code-refactoring-guidelines
description: Use sempre que refatorar ou migrar código do Gambito Store (backend Quarkus ou frontend Angular), priorizando desempenho e manutenção.
---

# Code_Refactoring_Guidelines

## Backend (Quarkus + Hibernate)
- Evitar N+1: em listas que exibem relacionamentos (ex.: `JogoXadrez` → `KitPeca` → `ItemKit` → `Peca`),
  usar `join fetch` na query do repository ou DTO de projeção; conferir com `quarkus.hibernate-orm.log.sql=true`.
- Paginação sempre no banco (`PanacheQuery.page(...)` + `count()`), devolvendo `PageResponse`.
- Não devolver entidades na API; manter `record` DTO + mapper.
- Validação no DTO (Bean Validation); regras de negócio no `ServiceImpl`; `@Transactional` só onde escreve.
- Não remover `@RolesAllowed` para "facilitar teste": usar token (ver `README`/Keycloak) ou `@TestSecurity` nos testes.

## Frontend (Angular 22)
- Componentes standalone; `inject()`; estado com signals (app sem zone.js).
- Fluxo de controle `@if/@for/@switch` com `track`.
- Lazy loading (`loadComponent`) para telas novas.
- Paginação/filtro pesado no servidor quando o endpoint suportar.
- Não duplicar CSS: usar tokens `--gb-*` e classes `gb-*`.

## Processo
1. Rode os testes antes (`./mvnw test`, `npx ng test --watch=false`).
2. Faça a mudança em passos pequenos, com build verde a cada passo.
3. Rode os testes depois e compare.
4. Não faça commit na `main`; trabalhe na `tarefaCrudFront` (ou branch derivada).
