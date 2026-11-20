---
name: testes-backend
description: Use whenever creating, reviewing, debugging, or running tests for a Java/Quarkus backend, including unit, integration, REST/API, REST Assured, persistence, authorization, tenant isolation, regressions, transactions, and concurrency. Apply it when a backend change needs validation, even if the request does not explicitly ask for tests.
---

# Testes de backend

Ajude a demonstrar o comportamento real do backend Java/Quarkus por meio de testes confiáveis e reproduzíveis. Priorize contratos e efeitos observáveis pela perspectiva de quem usa a API ou o serviço, sem acoplar testes a detalhes internos que não fazem parte do requisito.

## Contexto antes dos testes

1. Leia `backend/AGENTS.md`, `backend/CLAUDE.md` e as instruções locais aplicáveis. Consulte `backend/README.md`, `backend/RFC7807.md`, requisitos e documentação do domínio que definem o comportamento esperado.
2. Examine testes existentes próximos à mudança, a estrutura de Resource/Service/Repository, configuração de teste, dependências e forma de execução no `pom.xml`. Reutilize factories, helpers, fixtures, tokens de teste e convenções já adotadas.
3. Identifique comportamento aprovado, resultados esperados e casos fora do escopo. Não enfraqueça regras, segurança, asserts ou testes existentes para acomodar a implementação.
4. Antes de escrever testes de comportamento novo ou ambíguo, esclareça a regra esperada. Um teste não deve transformar uma suposição em decisão de domínio.

## Escolha do nível de teste

- **Unitário:** use para lógica isolada de serviço ou transformação quando mocks não ocultarem o comportamento importante. Prefira testes claros com JUnit e dependências mínimas.
- **Integração de persistência:** use Quarkus Test com Hibernate ORM/Panache para mappings, consultas, constraints, transações e interação com banco.
- **API/Resource:** use `@QuarkusTest` e REST Assured para validar rotas, JSON, status HTTP, cabeçalhos, autenticação/autorização e payloads de erro. Verifique o contrato observável, não somente chamada interna do método.
- Use o menor nível que prove o requisito, mas não substitua por teste unitário um comportamento que depende de framework, banco, autenticação ou serialização.

## Banco de teste: PostgreSQL e Dev Services

- Prefira PostgreSQL real via Quarkus Dev Services nos testes de integração que dependam de comportamento PostgreSQL, Hibernate, migrations, SQL, constraints, locking, índices ou tipos. Confirme se as dependências/configuração e o runtime de containers necessários estão disponíveis antes de afirmar que Dev Services foi usado.
- Leia a configuração de teste atual. Neste projeto, `backend/src/test/resources/application.properties` configura H2, desabilita Dev Services e Flyway e usa geração `drop-and-create`; portanto, os testes existentes não validam por si só migrations nem semântica específica do PostgreSQL.
- Não altere a configuração compartilhada, adicione dependências ou introduza Dev Services como efeito colateral sem necessidade aprovada. Se um teste PostgreSQL for necessário, implemente a configuração isolada conforme os perfis/padrões do projeto e preserve o fluxo normal dos demais testes.
- Se Dev Services não puder iniciar, não chame um teste H2 de teste PostgreSQL. Informe claramente qual banco foi utilizado e por que a validação real não ocorreu.
- Separe dados por teste e evite depender de ordem de execução, banco compartilhado ou estado que sobra entre testes.

## Matriz de comportamento

Escolha os casos aplicáveis ao requisito; não acrescente regras não aprovadas só para aumentar cobertura.

- **Sucesso:** status, conteúdo, campos relevantes, efeitos persistidos e transições válidas.
- **Erros e validações:** dados inválidos/ausentes, recurso inexistente, conflito e formato/status documentados (incluindo Problem Details, quando aplicável).
- **Autenticação e autorização:** sem token, token válido e papel correto/incorreto; teste os limites das rotas públicas, de cliente e administrativas conforme o contrato.
- **Tenants e referências:** acesso a dados próprios, rejeição de leitura/escrita entre tenants, IDs de outros tenants e tentativa de criar relacionamentos cruzados. Verifique que falhas não alteram dados.
- **Transações:** atomicidade de operações relacionadas, rollback em falha intermediária e ausência de efeitos parciais.
- **Agenda e concorrência:** conflitos de horário/recurso, operações simultâneas e resultado determinístico segundo a regra aprovada. Use PostgreSQL real quando a garantia depender de locks ou isolamento de banco.
- **Histórico e imutabilidade:** mudanças permitidas preservam histórico; snapshots de pedido/dados históricos não mudam indevidamente quando o cadastro de origem é alterado. Teste somente quando esses comportamentos forem requisitos documentados.
- **Regressão:** mantenha casos de borda dos fluxos existentes e contratos consumidores diretamente afetados.

## Como escrever bons testes

- Use nomes que descrevam cenário e resultado. Estruture arrange/act/assert de modo legível e mantenha cada teste focado em uma razão de falha.
- Faça asserts de efeitos observáveis: status, corpo, dados persistidos e inexistência de efeitos proibidos. Evite verificar chamadas internas ou implementação privada sem necessidade.
- Prefira dados explícitos e válidos por padrão; altere uma condição por cenário para que a causa da falha seja clara.
- Em testes REST Assured, envie DTOs e verifique contratos serializados, códigos HTTP, campos importantes e `Content-Type`. Não exponha entidades JPA nos asserts como se esse fosse o contrato público.
- Para autorização, use o mecanismo de teste do projeto (por exemplo, `@TestSecurity`) e inclua casos negativos. Não remova `@RolesAllowed`, não desative autenticação e não faça mocking que ignore o controle sob teste.
- Para persistência, valide constraints no banco e isolamento entre testes. `flush`/`clear` pode ser necessário para confirmar que o resultado não veio somente do persistence context.
- Para concorrência, coordene operações concorrentes de forma controlada e faça asserts sobre o estado final, conflito ou serialização esperado; evite `sleep` e testes probabilísticos.
- Não use assertions vagas, como apenas “não lançou exceção”, quando o contrato exige status, conteúdo ou estado final específico.

## Execução e comunicação de resultados

1. Execute primeiro o teste ou seletor mais focado e depois amplie para o conjunto pertinente; no backend, use `cd backend && ./mvnw test` quando apropriado.
2. Analise o código de saída, resumo de testes e falhas. Se houver erro, diferencie falha de teste, falha de compilação, dependência/infraestrutura ausente e comportamento do produto.
3. **Nunca declare testes aprovados sem executá-los.** Não infira sucesso por código compilável, testes preexistentes ou inspeção visual.
4. Relate os comandos exatos executados, quais cenários foram de fato cobertos, resultado observado e limitações. Se não executou, diga “não executado”; se foi parcial, detalhe a seleção.
5. Ao revisar testes, reporte lacunas com cenário, risco e localização, sem afirmar que a ausência de teste prova um defeito. Ao implementar, resuma cobertura adicionada e evidência executada.
