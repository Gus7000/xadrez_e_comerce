# Instruções para agentes — frontend

## Stack e organização
- Frontend em Angular 22 standalone, TypeScript, Angular Material e `keycloak-js`; use os padrões já existentes em `src/app/`.
- A área administrativa fica em `src/app/admin/`; componentes compartilhados e telas legadas ficam em `src/app/components/`. Integrações ficam em `services/`, modelos em `models/`, configuração e utilitários em `core/`, e rotas em `app.routes.ts`.
- Preserve carregamento sob demanda (`loadComponent`) para telas e mantenha alterações de navegação coerentes com os guards e resolvers existentes.
- Use `signal()` para estado de tela e Reactive Forms para formulários. Trate erros da API com os utilitários existentes, como `core/http-erro.ts`, sem ocultar falhas.

## Integração e regras de negócio
- Use `core/api.ts` e os services existentes para chamadas à API; não espalhe URLs ou lógica HTTP pelos componentes.
- O client do frontend é público (`frontend-app`) com PKCE. Nunca use ou exponha o client `backend-api` ou seu segredo no navegador.
- A autenticação e autorização dependem dos serviços, interceptors e guards existentes; preserve esse fluxo ao criar rotas ou chamadas protegidas.
- O único produto vendável é o conjunto (`JogoXadrez`); kit, peças, tabuleiro e relógio são componentes, e pagamentos são simulados.
- Para listagens administrativas, siga a paginação no servidor e os padrões de `admin/shared/lista-base.ts` e `PageResponse`; não ordene apenas a página carregada como se fosse o conjunto completo.

## Interface e testes
- Siga a referência visual em `design/stitch/` e reutilize tokens `--gb-*` e classes `gb-*` de `src/styles.css` antes de criar estilos.
- Mantenha textos e mensagens de interface em pt-BR e respeite os padrões existentes de Angular Material, validação e feedback de erros.
- Execute `npm run build` para validar a compilação e `npx ng test --watch=false` para os testes afetados. `npm start` inicia o servidor local.

## Skills do frontend
- Para componentes, rotas, formulários, services HTTP e integração com APIs, consulte `../.claude/skills/angular-frontend/SKILL.md`.
- Para apresentação visual, responsividade, acessibilidade e estados de UI, consulte `../.claude/skills/ui-frontend/SKILL.md`.
- Para criar, revisar ou executar testes, consulte `../.claude/skills/testes-frontend/SKILL.md`.
- Para OIDC/Keycloak, sessão, guards, interceptors e tokens, consulte `../.claude/skills/seguranca-frontend-oidc/SKILL.md`.
- Para telas administrativas, consulte também `../.claude/skills/gambito-admin-angular/SKILL.md`.
