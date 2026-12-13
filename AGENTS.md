# Instruções para agentes — Gambito Store

## Contexto do repositório
- Este repositório contém `backend/` (Java/Quarkus) e `frontend/` (Angular). Consulte as instruções locais da pasta antes de alterar código nela; elas complementam estas diretrizes.
- Consulte requisitos, documentação do domínio e contratos existentes antes de implementar. Não invente regras de negócio, entidades, endpoints, campos ou permissões.
- O produto vendável é o conjunto completo (`JogoXadrez`); componentes não são vendidos separadamente; cartão e boleto são simulados e o Pix pode ser real via Mercado Pago (`PIX_GATEWAY`, padrão simulado). Preserve essas regras aprovadas.

## Regras compartilhadas
- Mantenha alterações dentro do escopo solicitado. Mudanças que atravessem backend e frontend, alterem contratos de API ou introduzam decisões de domínio exigem aprovação explícita.
- Não versionar segredos, tokens, credenciais ou dados sensíveis. Não exponha o client secret do backend no navegador.
- Antes de concluir, revise o diff e execute os testes/build pertinentes. Relate comandos e resultados reais; não declare validação que não foi executada.
- Responda em pt-BR, salvo pedido diferente.

## Skills do projeto
Use a skill pertinente quando a tarefa corresponder ao seu escopo:
- Backend Quarkus: `.claude/skills/quarkus-backend/SKILL.md`
- Persistência PostgreSQL/JPA/Flyway: `.claude/skills/persistencia-postgresql/SKILL.md`
- Testes backend: `.claude/skills/testes-backend/SKILL.md`
- Armazenamento compatível com S3: `.claude/skills/armazenamento-s3/SKILL.md`
- Frontend Angular: `.claude/skills/angular-frontend/SKILL.md`
- UI e acessibilidade: `.claude/skills/ui-frontend/SKILL.md`
- Testes frontend: `.claude/skills/testes-frontend/SKILL.md`
- Segurança OIDC/Keycloak no frontend: `.claude/skills/seguranca-frontend-oidc/SKILL.md`
- Diagrama de classes PlantUML: `.claude/skills/uml-classes/SKILL.md`
- Telas da administração Angular: `.claude/skills/gambito-admin-angular/SKILL.md`
- Refatorações: `.claude/skills/code-refactoring-guidelines/SKILL.md`
