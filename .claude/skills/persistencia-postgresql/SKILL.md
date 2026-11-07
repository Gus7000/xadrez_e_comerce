---
name: persistencia-postgresql
description: Use whenever implementing, changing, or reviewing Java persistence with PostgreSQL, Hibernate ORM, JPA, Panache repositories, or Flyway. Trigger for entity mappings, repositories, SQL queries, migrations, indexes, constraints, transactions, tenant isolation, and concurrent updates, even when the request describes a feature without naming the persistence layer.
---

# Persistência PostgreSQL

Guie mudanças de persistência no Gambito Store pela arquitetura existente, pelas regras aprovadas do domínio e pela integridade dos dados. Trate o banco como parte do contrato da aplicação: um mapeamento ou migration incorreto pode permitir estados inválidos ou tornar dados existentes inacessíveis.

## Inspeção antes de implementar

1. Leia `backend/AGENTS.md`, `backend/CLAUDE.md`, o `backend/README.md` e as instruções locais aplicáveis. Consulte os requisitos de negócio e a documentação do domínio relevante.
2. Examine `diagramas/diagramaDeClasses.plantuml` e os diagramas/requisitos relacionados. Compare o modelo conceitual com as entidades, repositories, migrations, configuração Hibernate/Flyway e testes existentes.
3. Procure entidades e relacionamentos semelhantes, convenções de nomes, estratégia de IDs, herança, tipos de coluna, callbacks de auditoria, constraints e versão mais recente de migration. Siga os padrões existentes quando compatíveis com o domínio aprovado.
4. Separe decisões aprovadas de lacunas ou conflitos. Código existente é contexto, não aprovação para criar novas regras. Não deduza cardinalidade, nulabilidade, exclusividade, retenção ou comportamento de concorrência apenas pelo nome de um atributo.
5. Delimite o escopo e identifique se a mudança afeta dados existentes ou exige decisão de domínio antes de editar arquivos.

## Limites de aprovação

- Implemente mudanças de persistência somente quando forem solicitadas e sustentadas por requisitos ou decisões de domínio aprovadas.
- Não crie nem altere entidades, relacionamentos, schema ou migrations para materializar um conceito, cardinalidade, regra de unicidade, política de tenant ou comportamento novo que ainda não tenha aprovação explícita.
- Se a implementação depender de uma decisão nova ou ambígua, explique a alternativa necessária e peça aprovação antes de alterar o modelo ou banco. Não esconda a decisão em annotations, SQL, defaults ou dados seed.
- Correções técnicas que preservam o modelo e as regras já aprovados podem seguir a solicitação, sem ampliar o domínio.

## Entidades, mappings e repositories

- Preserve a separação de domínio e os padrões de `model`/Entity e `repository` do backend. Use Panache e as abstrações existentes; mantenha consultas e persistência nos repositories, sem deslocar regras de negócio para eles.
- Mantenha atributos de entidade `private` e forneça acessores explícitos conforme as convenções do projeto. Evite estado público, setters genéricos que permitam quebrar invariantes e exposição de detalhes de persistência pela API.
- Mapeie tipos e relacionamentos JPA de forma explícita quando necessário para evitar defaults ambíguos. Revise lado proprietário, cascades, `fetch`, nulabilidade, cardinalidade, ciclo de vida e exclusão antes de alterar um relacionamento; não use `CascadeType.ALL` ou remoção em cascata por conveniência.
- Reforce invariantes no banco com `NOT NULL`, `FOREIGN KEY`, `UNIQUE` e `CHECK` quando forem parte do contrato aprovado. Não use apenas validação de aplicação como garantia de integridade referencial.
- Escreva queries parametrizadas, com nomes e tipos claros. Não concatene entrada do usuário em SQL/HQL/JPQL. Revise plano/volume esperado antes de adicionar joins, ordenação ou paginação que possam degradar consultas.
- Adicione índices com base em padrões de consulta e constraints aprovadas; considere seletividade, ordem das colunas em índices compostos e custo de escrita. Evite índices redundantes ou criados apenas por suposição.

## Tenancy e integridade de relações

- Primeiro confirme se o domínio e o código definem multi-tenancy, qual é a identidade confiável do tenant e como as entidades são isoladas. Não introduza tenant, estratégia de resolução ou política de compartilhamento sem aprovação explícita.
- Para registros que pertencem a um tenant, trate o tenant como obrigatório: a associação/chave deve ser não nula, definida a partir do contexto confiável e não aceita como uma escolha livre do cliente. Não use tenant nulo como fallback.
- Aplique o escopo do tenant nas leituras, atualizações e exclusões. Ao relacionar registros tenant-scoped, garanta que ambos pertencem ao mesmo tenant; use constraints/chaves estrangeiras compostas ou mecanismo equivalente quando compatível com o schema e aprovado.
- Não confie apenas em filtros da aplicação para impedir relações cruzadas. Considere também IDs adivinháveis, chaves únicas que precisam ser tenant-scoped e operações em lote.
- Se não houver um modelo ou mecanismo confiável documentado, trate tenant como decisão pendente e peça aprovação; não invente uma solução parcial.

## Migrations e compatibilidade de dados

- Use migrations SQL versionadas no diretório e no formato já adotados pelo Flyway. Crie uma nova migration para mudança de schema aprovada; nunca reescreva uma migration que possa já ter sido aplicada em algum ambiente.
- Torne migrations seguras para dados existentes: examine volume, nulabilidade, defaults, preenchimento dos registros antigos, locks e compatibilidade entre versões da aplicação durante deploy. Planeje mudanças destrutivas ou backfills explicitamente.
- Preserve integridade referencial e ordem de criação/remoção das constraints. Evite `DROP`, truncamento ou alteração destrutiva sem autorização clara e plano de dados.
- Mantenha a estratégia de evolução do schema existente. Não altere configuração de geração automática do Hibernate, datasource ou baseline do Flyway como atalho para contornar migrations.
- Verifique que a migration se aplica em banco limpo e que funciona sobre um schema/dados anteriores representativos, usando os testes e ferramentas disponíveis no projeto.

## Transações e concorrência

- Delimite a transação no serviço/operação que coordena a escrita, conforme o padrão existente. Mantenha todas as alterações que precisam ser atômicas na mesma fronteira transacional e evite transações longas envolvendo chamadas externas.
- Avalie concorrência para atualizações de estoque, saldo, estado de pedido ou qualquer dado sujeito a escrita simultânea. Escolha locking otimista (`@Version`), locking pessimista ou operação SQL atômica conforme o requisito e o padrão já adotado.
- Não adicione ou remova `@Version`, locks, retries ou regras de conflito sem aprovação quando alterarem o comportamento do domínio. Uma falha de concorrência deve ser detectada e tratada explicitamente, não convertida em sucesso ou sobrescrita silenciosa.
- Teste rollback em falhas intermediárias e concorrência relevante, quando possível. Confirme que efeitos externos não são apresentados como concluídos antes do commit.

## Testes e evidências

1. Atualize testes de repository/integração para mappings, constraints, queries, migrations e transações afetados. Cubra nulabilidade, referências inválidas, isolamento entre tenants e conflitos concorrentes quando aplicável.
2. Considere diferenças entre H2 e PostgreSQL: um teste H2 não prova comportamento específico do PostgreSQL, de locks, índices, tipos ou SQL da migration. Use validação contra PostgreSQL quando o comportamento depender dessas diferenças e o ambiente permitir.
3. Execute os testes focados e, quando viável, `cd backend && ./mvnw test`. Valide migrations no fluxo existente do projeto. Não altere configurações ou relaxe constraints para fazer os testes passarem.
4. Revise o diff e registre comandos executados, resultados, limitações ambientais e evidências relevantes. Separe claramente o que foi testado do que não foi.
5. Ao concluir, resuma entidades/repositories/migrations afetados, constraints e decisões de domínio utilizadas, como foram tratados tenant e concorrência, e qualquer aprovação pendente. Nunca afirme que uma migration ou teste foi validado se não foi executado.
