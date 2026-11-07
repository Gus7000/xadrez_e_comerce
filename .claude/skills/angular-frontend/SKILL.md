---
name: angular-frontend
description: Use whenever implementing, changing, or reviewing an Angular standalone frontend, including components, routes, forms, HTTP services, models, guards, session state, lists, create/edit flows, and API integration. Apply it when a user asks for a frontend feature or UI behavior, even if they do not explicitly name Angular.
---

# Frontend Angular standalone

Oriente mudanças no frontend Angular pelos contratos aprovados, arquitetura e padrões visuais já existentes. Mantenha componentes focados em apresentação e interação, services responsáveis por comunicação HTTP e core responsável por configuração transversal (API, autenticação, erros e guards).

## Antes de alterar arquivos

1. Leia `frontend/AGENTS.md`, `frontend/README.md` e instruções aplicáveis do repositório, como `AGENTS.md`/`CLAUDE.md` na raiz ou instruções da área.
2. Examine rotas, componente semelhante, service, modelo, guards, interceptors, tratamento de erro, estilos globais e testes existentes. Para uma tela administrativa, consulte também `design/stitch/` e `.claude/skills/gambito-admin-angular/SKILL.md`.
3. Identifique o contrato HTTP real antes de implementar a integração. Consulte o backend apenas para leitura do contrato relevante (Resource, DTOs e autorização) ou a documentação da API; não invente rotas, verbos, parâmetros, filtros, paginação, campos de modelo ou mensagens.
4. Separe comportamento aprovado de decisões pendentes. Se UI/fluxo depender de novo endpoint, campo, permissão, regra de negócio, estado ou dependência, apresente a necessidade e peça aprovação em vez de simular ou presumir o contrato.
5. Delimite o escopo frontend da alteração. Não faça alterações no backend como parte de uma tarefa frontend sem autorização explícita separada.

## Padrões Angular do projeto

- Mantenha componentes standalone e use `inject()` nos componentes/serviços novos conforme o padrão local. Preserve o carregamento sob demanda (`loadComponent`) para telas e rotas quando aplicável.
- A aplicação é zoneless: use `signal()`/`computed()` para estado que afeta a tela, em vez de propriedades comuns atualizadas em callbacks assíncronos. Siga os padrões de RxJS/signals existentes e evite subscrições sem lifecycle/cleanup.
- Use Reactive Forms para formulários. Centralize regras e construtores de forms conforme os padrões existentes; alinhe validadores ao contrato de entrada aprovado. Não invente regras de domínio no frontend nem dependa apenas da validação do cliente.
- Encapsule chamadas HTTP em services. Use `core/api.ts`/`API_URL`, models tipados e helpers de erro existentes; não espalhe URLs, serialização ou tratamento de HTTP pelos componentes.
- Preserve os tipos reais do contrato, inclusive campos opcionais, enums, `PageResponse`, status e formatos Problem Details quando existentes. Não use `any` para contornar incompatibilidades.
- Reutilize Angular Material/CDK, componentes comuns e tokens/classes `--gb-*`/`gb-*`. Siga os padrões locais de layout, responsividade, acessibilidade, idioma pt-BR e design; evite introduzir estilos ou componentes duplicados.
- Use controle de template Angular (`@if`, `@for`, `@switch`) e uma chave `track` estável em listas, conforme a versão e os exemplos locais.

## Estados de tela e fluxos

- Para cada leitura assíncrona, represente carregamento, sucesso, vazio e erro de modo explícito e acessível. Diferencie lista vazia de falha; não esconda erros como lista vazia nem apresente fallback como sucesso.
- Preserve mensagens de erro e utilitários existentes, como `core/http-erro.ts`, incluindo conversão de erros de API para o campo/formulário correto. Não exponha stack traces ou detalhes internos.
- Em envio de formulário, evite submissões duplicadas, mostre progresso e confirmação apenas após sucesso real. Em falha, preserve os dados digitados e informe o erro recuperável.
- Em edição, obtenha o identificador e os dados da rota segundo o padrão existente; não envie campos que a API não aceita e não preencha defaults que alterem sem autorização o significado dos dados.
- Em listagens, use paginação, busca, ordenação e filtros que o endpoint realmente suporta. Se a API pagina no servidor, mantenha total, page e pageSize coerentes; não apresente ordenação local de uma página como se ordenasse o conjunto inteiro.
- Confirme/explique ações destrutivas conforme o padrão compartilhado do projeto. Atualize ou invalide dados exibidos após criar, editar ou excluir com o mecanismo existente, sem duplicar estado desnecessariamente.

## Autenticação, sessão e permissões

- Preserve o fluxo Keycloak existente: client frontend público, PKCE, services, interceptors e guards. Nunca coloque o client `backend-api`, client secret, token ou credencial de servidor no bundle do navegador.
- Aplique guards e controles de interface conforme as permissões e rotas aprovadas; o controle visual complementa, mas não substitui autorização no servidor.
- Não crie papéis, claims, escopos ou novos estados de sessão por suposição. Consulte a configuração e os serviços existentes; se a permissão necessária não estiver documentada, solicite decisão.
- Evite guardar dados sensíveis além do necessário e não registre tokens ou dados pessoais em logs/telemetria.

## Limites de alteração

- Não altere backend, endpoints, DTOs, contratos HTTP, regras de negócio, autorização do servidor, schema ou migrations em resposta a uma necessidade percebida no frontend sem aprovação explícita.
- Não instale, remova ou atualize dependências, Angular/Material/CDK, configuração de build ou ferramentas sem autorização. Antes, verifique se o projeto já oferece a capacidade necessária.
- Não use mocks, defaults ou dados hardcoded em produção para mascarar endpoint ausente ou falha. Para protótipos, diferencie claramente comportamento simulado e peça aprovação quando afetar o escopo.

## Testes, build e entrega

1. Atualize ou acrescente testes de componente/service/rota relevantes segundo o padrão existente. Cubra fluxo de sucesso, carregamento, vazio, erro, validação, permissões e casos de borda aplicáveis.
2. Execute o teste focalizado e, quando apropriado, `cd frontend && npx ng test --watch=false`. Execute também `cd frontend && npm run build` para validar compilação quando a mudança afetar o frontend.
3. Inspecione erros de TypeScript/template, falhas de testes, acessibilidade básica e o diff final. Não declare testes ou build aprovados sem executá-los; informe comandos e resultados reais e identifique limitações.
4. Ao concluir, resuma arquivos e comportamentos alterados, contrato frontend utilizado, estados de UI cobertos, testes/build executados e decisões pendentes. Informe claramente se nenhuma alteração no backend ou contrato foi feita.
