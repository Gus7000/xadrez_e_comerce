---
name: gambito-admin-angular
description: Use ao criar ou alterar telas da área administrativa Angular do Gambito Store (frontend/src/app/admin), para seguir o layout do protótipo Stitch e os padrões do projeto.
---

# Telas administrativas do Gambito Store (Angular 22 + Material)

## Antes de codar
1. Abra a referência da tela em `design/stitch/<pasta>/screen.png` (ou busque pelo MCP `stitch`).
2. Leia o contrato no backend: `src/main/java/br/unitins/tp1/xadrez/e/comerce/DTO/*RequestDTO.java`
   e `*ResponseDTO.java`, e o `resource/*Resource.java` (rota, parâmetros, `@RolesAllowed`).
3. Espelhe o contrato em `frontend/src/app/models/admin.model.ts`.

## Padrões obrigatórios
- Componente **standalone**, `inject()` para dependências, estado em **`signal()`/`computed()`** (app zoneless).
- Service em `services/<entidade>.service.ts` usando `API_URL` de `core/api.ts`.
- Lista: estender `admin/shared/lista-base.ts` (carregar, filtrar, paginar no cliente, excluir com `ConfirmDialog`).
  Se o endpoint for paginado no servidor (`PageResponse`), use `MatPaginator` com `length/pageIndex/pageSize` em signals.
- Erro/vazio/sem acesso: `<app-estado-vazio [status]="erroStatus()" rota="/admin/..."/>`.
- Formulário: Reactive Forms, um `mat-error` por regra, regras iguais às do Bean Validation do DTO,
  `markAllAsTouched()` antes de enviar, `aplicarErrosNoForm()` + `mensagemErro()` no erro HTTP.
- Edição por rota `.../edit/:id` lida com `input<string>()` (`withComponentInputBinding`).
- Rota nova com `loadComponent` e `data: { breadcrumb: '...' }` em `app.routes.ts`.

## Visual (Walnut & Paper)
- Página: `<section class="gb-page">` + `gb-page-head` + `<h1 class="gb-title">`.
- Cartões `gb-card` / `gb-card-pad` / `gb-card-accent` (borda latão à esquerda em formulários).
- Tabela `mat-table` com classe `gb-table`; números com `gb-num`; ações com `gb-col-actions`.
- Status sempre com rótulo: `gb-chip gb-chip-ok|warn|danger|info|neutral|brass`.
- Botão principal de página: `mat-flat-button class="gb-btn-ink"`; demais `mat-flat-button`/`mat-stroked-button`.
- Sem sombras; cantos 2–8px; títulos em EB Garamond (`gb-serif`).

## Validar
`cd frontend && npx ng build && npx ng test --watch=false`
