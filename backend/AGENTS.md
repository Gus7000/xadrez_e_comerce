# Instruções para agentes — backend

## Contexto e arquitetura
- API do Gambito Store em Java 25 e Quarkus 3.39; mantenha a versão do Java definida no `pom.xml`.
- Código Java em `src/main/java/br/unitins/tp1/xadrez/e/comerce/`, organizado em `resource`, `service`, `repository`, `model`, `DTO`, `mapper` e `exception`.
- Preserve o fluxo `resource → service → repository → model`. Services seguem interface + implementação quando esse padrão já existe.
- Use DTOs (`record`) na fronteira da API, validação Bean Validation e mappers; não exponha entidades diretamente.
- Confira `README.md` para inicialização e rotas, e `RFC7807.md` para o formato de erros antes de alterar contratos.

## Regras de negócio e API
- O único produto vendável é o conjunto (`JogoXadrez`), composto por kit de peças e tabuleiro, com relógio opcional. Componentes não são vendidos separadamente.
- Pagamentos são simulados; não integre um gateway real sem requisito explícito.
- Mantenha os contextos das rotas: `/cliente/*` público, `/me/*` para `CLIENTE` e `/admin/*` para `ADMIN`. A autenticação é delegada ao Keycloak; não crie login local na API.
- Preserve os contratos existentes, incluindo paginação administrativa com `PageResponse<T>` e busca quando aplicável.
- Respostas de erro seguem Problem Details (`application/problem+json`); mantenha os status e campos documentados em `RFC7807.md`.
- Nunca devolva segredos em código ou arquivos versionados. O segredo do client Keycloak é fornecido por variável de ambiente.

## Testes e comandos
- Testes ficam em `src/test/java/`; siga os testes existentes de resource, service e repository ao adicionar cobertura.
- Execute `./mvnw test` para validar alterações. Para desenvolvimento, `./mvnw quarkus:dev`; a aplicação depende da infraestrutura descrita no `README.md`.
- O PostgreSQL é usado em desenvolvimento e o perfil de teste configura H2. Não altere a configuração de banco sem necessidade da tarefa.

## Skills do backend
- Para endpoints, Resources, Services, Repositories, DTOs e regras de API, consulte `../.claude/skills/quarkus-backend/SKILL.md`.
- Para entidades, mappings JPA, consultas, transações, schema e Flyway, consulte `../.claude/skills/persistencia-postgresql/SKILL.md`.
- Para criar, revisar ou executar testes, consulte `../.claude/skills/testes-backend/SKILL.md`.
- Para integração S3/Garage/Amazon S3 e ciclo de vida de arquivos, consulte `../.claude/skills/armazenamento-s3/SKILL.md`.
- Se a tarefa envolver diagramas de classes PlantUML, consulte `../.claude/skills/uml-classes/SKILL.md`; alterações no diagrama não autorizam mudanças no código ou banco.
