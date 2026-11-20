---
name: testes-frontend
description: Use whenever creating, reviewing, debugging, or running tests for an Angular frontend, including components, HTTP services, forms, routes, guards, interceptors, session state, error flows, and regressions. Trigger when frontend behavior needs validation even if the user does not explicitly request tests.
---

# Testes de frontend Angular

Oriente testes que demonstrem o comportamento observável do frontend, sem acoplamento desnecessário a detalhes internos. Um teste que apenas instancia um componente não comprova interação, validação, integração HTTP ou estado visual; escolha asserts que provem o requisito real.

## Contexto antes de testar

1. Leia `frontend/AGENTS.md`, `frontend/README.md` e instruções aplicáveis do repositório. Consulte padrões de interface, documento de domínio e contrato de API relevantes ao comportamento.
2. Examine testes existentes próximos à mudança, componente/service/rota alvo, providers, configuração de auth/session, mocks/helpers e runner configurado. Preserve convenções já em uso e amplie-as com o menor escopo possível.
3. Identifique o resultado esperado e os estados de sucesso/erro. Não transforme comportamento ambíguo em regra de domínio por meio de um teste; peça esclarecimento quando necessário.
4. Escolha um nível adequado: teste unitário para lógica isolada, componente para template/interação, service para requisições HTTP, e teste de rota/integração quando guard, interceptor, router ou composição real estiver em questão.

## Runner e execução no projeto

- Verifique `frontend/angular.json` e `frontend/package.json` antes de escolher comandos. Neste projeto, o target `test` usa o builder de testes unitários do Angular CLI (`@angular/build:unit-test`) e o runner Vitest.
- Use `cd frontend && npx ng test --watch=false` para execução não interativa dos testes, ou o seletor focalizado suportado pela versão instalada. Não assuma que Karma/Jasmine, Jest, Playwright ou um comando específico de filtro está configurado.
- Execute primeiro o teste focalizado; depois rode o conjunto relevante ou todos os testes quando a mudança justificar. Para alterações de frontend, considere também `cd frontend && npm run build`.
- Se o comando necessário não existir ou falhar por dependência/configuração/ambiente, informe exatamente o ocorrido. Não altere dependências, runner ou configuração de teste sem autorização e necessidade explícitas.

## Matriz de comportamento

Cubra apenas o que se aplica ao requisito aprovado, priorizando resultados que uma pessoa usuária ou consumidor do service consegue observar:

- **Renderização:** conteúdo, controles, labels e rótulos corretos; condicional de permissões e ausência de elementos não autorizados na interface.
- **Interação:** clique, teclado, navegação, filtros, paginação, seleção e confirmação resultam no comportamento esperado.
- **Formulários:** campos associados a labels, validadores e mensagens por erro, estado touched/dirty, marcação de campos antes do envio e bloqueio de payload inválido.
- **HTTP services:** método, URL derivada da configuração (`API_URL`), parâmetros, corpo e tratamento de respostas; use `HttpTestingController`/providers de teste quando compatível com os padrões instalados.
- **Estados assíncronos:** carregamento visível, sucesso, vazio e erro distintos; dados não devem desaparecer nem ser apresentados como sucesso quando ocorre falha.
- **Rotas e autorização visual:** navegação permitida/negada conforme o guard e a configuração existente. Teste o fluxo integrado quando a composição router/guard for parte do comportamento.
- **Interceptors e sessão:** inclusão de credenciais somente onde apropriado, renovação/expiração, resposta a sessão expirada e limpeza/redirect conforme o comportamento existente; nunca exponha nem fixe tokens reais nos testes.
- **Submissão duplicada:** submissões rápidas ou repetidas não devem produzir múltiplas operações quando a tela promete bloqueio; verifique também o feedback visual durante a operação.
- **Regressão:** preserve contratos, navegação e casos de borda de funcionalidades afetadas.

## Boas práticas

- Faça asserts de DOM, acessibilidade básica, navegação, chamadas HTTP observadas e efeitos apresentados. Evite testar apenas propriedades privadas, chamadas internas ou snapshot amplo e frágil.
- Use componentes standalone nos `imports` do TestBed conforme o projeto. Prove interação pelo template sempre que o template participar do requisito, e sincronize estados assíncronos usando utilitários Angular adequados em vez de esperas arbitrárias.
- Para forms, submeta dados inválidos e válidos e confirme tanto mensagens/disabled state quanto requisição emitida ou sua ausência. O client-side validation complementa, mas não representa validação do servidor.
- Para HTTP, verifique a requisição e responda explicitamente com sucesso ou erro; confirme comportamento de loading e erro no componente e uso correto de parâmetros/body no service.
- Para guards/interceptors/sessão, cubra caminhos positivos e negativos sem desabilitar o mecanismo testado. Use mocks somente nas fronteiras necessárias, sem simular como verdadeiro o comportamento que o teste deve validar.
- Mantenha cada teste determinístico: dados isolados, sem dependência da ordem, do relógio real, de rede, de serviço externo ou de token verdadeiro.
- Não escreva cobertura por contagem de linhas nem use testes que passam sem asserts úteis. Um teste que não foi executado não comprova comportamento.

## Limites de escopo

- Não altere backend, contratos de API, regras de negócio, endpoints ou autorização para facilitar testes frontend.
- Não enfraqueça guards, interceptors, validators ou asserts existentes para obter aprovação. Corrija fixtures e providers sem mascarar a falha sob teste.
- Não adicione dependências ou mude configuração/runner sem autorização explícita. Reutilize Angular Testing APIs, Vitest e ferramentas já instaladas.

## Evidência e relato

1. Execute os testes escritos/alterados e registre os comandos exatos, seleção, resultado e resumo de pass/fail. Para evidência completa, informe também o resultado do build quando executado.
2. **Não declare cobertura ou aprovação sem evidência.** Não diga “passou” com base em inspeção, compilação isolada, testes anteriores ou código que apenas foi adicionado. Se não executou, diga “não executado”; se foi parcial, detalhe a seleção.
3. Ao analisar falhas, diferencie erro de teste, compilação, ambiente, dependência e defeito de comportamento. Não silencie falhas nem trate infraestrutura indisponível como sucesso.
4. Ao concluir, descreva cenários cobertos e não cobertos, resultados realmente observados, limitações e eventuais decisões pendentes. Não confunda existência de um teste com cobertura comprovada de um fluxo.
