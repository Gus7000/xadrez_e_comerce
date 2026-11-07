---
name: armazenamento-s3
description: Use whenever implementing, changing, or reviewing backend object-storage behavior compatible with S3, including Garage or Amazon S3 integration, uploads, downloads, deletion, object keys, metadata, image processing, cleanup, recovery, and purge. Apply this skill even when a feature request only mentions attaching, serving, or removing files.
---

# Armazenamento de objetos compatível com S3

Oriente integrações de armazenamento do backend separando o domínio da infraestrutura externa. Use o banco para metadados e referências de negócio; use o object storage para bytes dos arquivos. Como banco de dados e storage não compartilham uma transação ACID, planeje explicitamente estados intermediários, falhas parciais e recuperação.

## Antes de implementar

1. Leia `backend/AGENTS.md`, `backend/CLAUDE.md` e as instruções locais aplicáveis. Consulte o `README.md`, requisitos e documentação do domínio que definem o ciclo de vida do arquivo e quem pode enviar, ler ou remover.
2. Examine a arquitetura Resource → Service → Repository → Entity, DTOs, autorização, transações, configuração de ambiente, dependências e testes existentes. Procure integrações de infraestrutura semelhantes para reutilizar convenções sem acoplar o domínio ao provedor.
3. Separe requisitos aprovados de decisões pendentes. Não infira que imagens são públicas, que um bucket é público, que um usuário pode sobrescrever arquivos, ou que existe retenção/expurgo automático.
4. Antes de escolher provedor, biblioteca, permissões, política de retenção, limites de upload, formatos suportados ou URL assinada, procure uma decisão existente. Se estiver ausente e for necessária, peça aprovação em vez de inventar.

## Limites para decisões de produto e infraestrutura

- Não escolha Garage, Amazon S3 ou outro serviço como provedor de produção sem decisão explícita do projeto. Preserve uma abstração pequena na fronteira de infraestrutura quando isso combinar com os padrões existentes; não crie uma camada genérica de provedores sem necessidade.
- Não defina permissões de bucket, ACL, política de acesso, criptografia gerenciada pelo provedor, retenção, expurgo ou recuperação sem decisão explícita. Não torne objetos publicamente acessíveis por conveniência.
- Não exponha URL pública permanente. Entregue arquivos por um endpoint autorizado ou mecanismo temporário aprovado. Se URLs assinadas forem necessárias, confirme a política e duração permitidas; não invente valores.
- Não crie nem altere entidades, schema ou migrations para armazenar metadados de arquivo sem aprovação quando isso introduzir um conceito ou regra de domínio novo. Siga a skill `persistencia-postgresql` para mudanças aprovadas no modelo e banco.
- Não acrescente sem aprovação requisitos como antivírus, moderação, transformação específica, versões, quota, retenção legal ou anonimização.

## Separação entre domínio, metadata e infraestrutura

- Mantenha domínio e casos de uso independentes do SDK S3. Concentre chamadas do provedor em um adaptador/serviço de infraestrutura conforme os padrões existentes; evite espalhar SDK, nomes de buckets ou endpoints Garage/AWS por Resources e regras de negócio.
- Persista no banco os metadados e a referência necessários ao ciclo de vida, conforme o modelo aprovado: identificador opaco da chave, tenant/proprietário, tipo e tamanho verificados, estado, timestamps e vínculo de domínio quando aplicável. Não persista bytes em colunas comuns nem use filename enviado pelo cliente como chave.
- Armazene o conteúdo fora do banco com chave opaca, única e não previsível. Gere a chave no servidor, sem concatenar entrada não confiável em caminhos de objeto. Defina prefixo por tenant somente segundo a política aprovada, e não considere prefixo, UUID ou segredo da chave como controle de autorização.
- Não retorne entidades JPA pela API. Exponha DTOs e URLs temporárias apenas segundo o contrato e a autorização existentes.
- Mantenha credenciais fora do código e do Git, usando a configuração segura já adotada pelo projeto. Não registre secrets, URLs assinadas, tokens, conteúdo do arquivo nem dados pessoais em logs.

## Upload e validação de conteúdo

- Valide o tamanho máximo antes de aceitar o corpo completo sempre que o framework permitir; imponha limites também na camada de aplicação e no proxy/servidor conforme configuração aprovada.
- Não confie no nome, extensão, `Content-Type` ou metadados declarados pelo cliente. Combine validação de tipo declarado com detecção do conteúdo real e allowlist de formatos aprovados.
- Para imagens, valide assinatura/formato real, dimensões, quantidade de pixels e limites de processamento. Proteja-se contra arquivos truncados, dimensões maliciosas, decompression bombs e consumo excessivo de memória/CPU. Não processe SVG como imagem segura sem uma política explícita para conteúdo ativo.
- Se houver reprocessamento, decodifique e recodifique para formatos aprovados, remova metadados sensíveis quando isso fizer parte da política aprovada, e limite dimensões e qualidade de saída. Preserve o original somente se permitido pelo domínio e retenção.
- Evite carregar arquivos grandes inteiros na memória; use streaming e limites de concorrência adequados. Rejeite entrada inválida com resposta consistente e sem deixar objetos parciais ou metadados ativos.
- Verifique autorização e escopo de tenant antes de emitir uma chave, iniciar upload, retornar conteúdo, sobrescrever ou excluir. O tenant deve vir do contexto autenticado confiável, não de um campo livre do request, salvo política explicitamente aprovada.

## Tenancy e acesso a objetos

- Associe cada referência de objeto ao tenant/proprietário aprovado no domínio. Ao buscar, ler, substituir ou excluir, verifique a relação objeto–tenant na aplicação; não confie em saber/fornecer a object key.
- Evite chaves previsíveis ou globalmente sequenciais e não aceite chave arbitrária do storage como entrada para operações de leitura ou deleção.
- Garanta que operações em lote e geração de links temporários respeitem o mesmo escopo. Teste IDs e chaves de outro tenant, sem revelar se o objeto existe quando essa distinção não for autorizada.
- Se o projeto não tiver modelo de tenant ou política de compartilhamento clara, registre a lacuna e peça decisão; não introduza isolamento apenas por convenção de prefixo.

## Consistência, falhas e idempotência

- Trate banco e storage como sistemas com falhas independentes; uma transação do banco não desfaz um PUT/DELETE remoto. Desenhe o fluxo aprovado para cada operação e não prometa atomicidade distribuída.
- Para upload, evite marcar metadata como disponível antes de confirmar o objeto. Use estados explícitos e transições idempotentes, ou outro fluxo já adotado, para distinguir pendente, pronto e falho sem expor conteúdo incompleto.
- Para exclusão, defina quando a referência fica indisponível e como uma falha do DELETE será repetida. Não perca a referência necessária para retry/limpeza antes de confirmar ou registrar a operação pendente.
- Considere timeout depois de um PUT bem-sucedido mas antes da confirmação, retries, duplicidade de mensagens e respostas perdidas. Repetir uma operação não deve criar referências duplicadas nem sobrescrever arquivo alheio.
- Use compensação, fila/outbox, job de reconciliação ou limpeza somente conforme padrões e decisões existentes. Não introduza garantias, estados, prazos ou deleção automática sem aprovação.
- Torne explícitos erros de upload, download, exclusão, processamento e indisponibilidade. Não converta falhas do provedor em sucesso vazio nem silencie exceções.

## Limpeza, recuperação e expurgo

- Diferencie objeto incompleto/orfão de arquivo válido sem referência imediata. Defina critério seguro para identificar órfãos com base em estado persistido, idade e margem para operações em andamento, conforme política aprovada.
- Faça jobs de recuperação/expurgo idempotentes, limitados e observáveis; registre contagens e falhas sem incluir conteúdo, credenciais ou URLs assinadas.
- Antes de apagar, confirme que a referência continua órfã e que pertence ao tenant/escopo do job. Prefira marcar para exclusão e retry quando a falha remota puder causar inconsistência.
- Não crie política de retenção ou expurgo de conteúdo válido por conta própria. Confirme retenção e restauração exigidas antes de remover definitivamente.

## Testes e evidências

1. Siga `testes-backend` para a estratégia geral. Teste a lógica de domínio com uma implementação controlada do adaptador e valide integração com o provedor usando o mecanismo de teste aprovado, sem depender de credenciais de produção.
2. Cubra sucesso e erro de upload/download/delete, conteúdo e tamanho inválidos, autorização, tenant incorreto, chaves não confiáveis, repetição/idempotência e falhas entre gravação de objeto e metadata.
3. Para imagens, inclua formatos inválidos, arquivos truncados, limites dimensionais/tamanho e falha do processador. Verifique que nenhum estado/objeto utilizável é publicado após falha.
4. Teste reconciliação, retry e limpeza sem apagar objetos válidos; cubra transições concorrentes quando fizerem parte do fluxo aprovado.
5. Execute os testes focados e, quando viável, `cd backend && ./mvnw test`. Relate os comandos exatos, resultados realmente observados e limitações. Nunca declare teste aprovado sem executá-lo.
6. Revise o diff e resuma os limites de acesso, ciclo de vida dos objetos, política aprovada, cenários testados e decisões ainda pendentes. Diferencie claramente validação local/mock de teste contra um serviço S3 compatível real.
