---
name: uml-classes
description: Use whenever creating, reviewing, or standardizing UML class diagrams in PlantUML, including class attributes and types, visibility, responsibilities, relationships, multiplicities, composition, aggregation, tenant-scoped associations, and comparison with implementation. Trigger for requests to update or inspect a class diagram, even when the user does not explicitly mention UML.
---

# Diagramas de classes UML em PlantUML

Ajude a manter diagramas de classes legíveis e fiéis ao domínio aprovado, distinguindo com clareza o que é proposta, regra conceitual e implementação existente. Um diagrama comunica decisões; uma alteração nele não autoriza por si só mudanças no código ou no banco.

## Antes de alterar o diagrama

1. Leia as instruções aplicáveis do repositório, como `AGENTS.md` e `CLAUDE.md`, e consulte os requisitos, regras de negócio, documentação do domínio e diagramas relacionados.
2. Examine o arquivo PlantUML existente, as classes correspondentes no código e os testes/documentos que esclareçam seu comportamento. Siga os padrões de nome, idioma, organização e formatação existentes.
3. Separe fatos confirmados de propostas e divergências. O diagrama atual ou uma classe existente pode estar desatualizado; nenhum deles, isoladamente, aprova uma nova regra de negócio.
4. Defina o escopo do pedido. Edite somente o(s) diagrama(s) solicitado(s) e os elementos relacionados.

## Modelagem e padronização

- Use PlantUML válido e notação consistente com o diagrama. Preserve cabeçalho/fechamento, agrupamentos, notas, nomes e formatação existentes, salvo pedido de padronização mais amplo.
- Represente classes com responsabilidades coesas. Inclua atributos e relações necessários para entender o domínio; não replique detalhes de implementação sem valor conceitual.
- Declare atributos como privados (`-`) por padrão. Use visibilidade pública (`+`), protegida (`#`) ou de pacote (`~`) apenas quando houver justificativa de domínio/contrato.
- Use tipos coerentes com a linguagem e contexto do projeto. Evite tipos vagos quando o domínio exigir precisão (por exemplo, datas, valores monetários, identificadores e enums). Não transforme um tipo sugerido em mudança de implementação.
- Explicite multiplicidades em cada extremidade de associação. Verifique a interpretação dos dois lados, nulabilidade, cardinalidade e opcionalidade com requisitos/código confirmados; não suponha que `1`, `0..1` ou `*` são equivalentes.
- Use associação para vínculo sem propriedade de ciclo de vida; agregação somente quando o significado de todo-parte compartilhado estiver claro; composição apenas quando a parte pertencer ao ciclo de vida exclusivo do composto. Não use losangos como decoração.
- Use herança para especialização substituível, não apenas para compartilhar atributos. Registre papéis, restrições ou comportamento relevante em notas/estereótipos quando isso esclarecer o desenho sem sobrecarregar o diagrama.
- Mostre responsabilidades e relações entre classes de domínio. Não modele endpoint, repository ou detalhes do banco em diagrama de domínio sem pedido explícito ou convenção do projeto.

## Tenancy e relações

- Consulte a política aprovada para identificar classes tenant-scoped, entidades globais e relações compartilhadas. Não invente uma classe `Tenant`, associação ou restrição de unicidade apenas para preencher o diagrama.
- Quando uma relação exigir que as duas pontas pertençam ao mesmo tenant, indique essa restrição de forma explícita (por exemplo, nota ou constraint UML apropriada) somente se ela estiver aprovada/documentada. Multiplicidade sozinha não expressa isolamento tenant.
- Diferencie uma relação conceitual entre entidades de sua implementação física por chave estrangeira. Registre a diferença quando relevante, sem alegar que o PlantUML representa todas as constraints reais.

## Comparação com código e banco

- Ao comparar diagrama e implementação, verifique classes, atributos, tipos, herança, relações, nulabilidade/cardinalidade e restrições observáveis. Apresente divergências com evidências e classifique-as como:
  - **confirmadas:** código/documentação e requisito aprovado mostram diferença;
  - **possíveis:** a informação disponível não resolve o significado;
  - **propostas:** alteração sugerida, ainda não aprovada.
- Não altere entidades, migrations, schema, DTOs, services ou testes porque o diagrama mudou. A direção diagrama→código não é automática.
- Se a mudança no diagrama representar nova cardinalidade, entidade, atributo, herança, propriedade de ciclo de vida ou regra tenant-scoped, registre a decisão pendente e peça aprovação antes de alterar código ou banco.
- Se houver conflito entre diagrama, código e regra de negócio, não o resolva silenciosamente. Descreva alternativas e impacto provável para aprovação do responsável pelo domínio.

## Verificação e entrega

1. Revise visualmente o PlantUML editado para garantir sintaxe, correspondência de nomes e relações sem ambiguidades. Se houver renderizador PlantUML disponível no projeto, execute a validação/renderização apropriada; não alegue validação por ferramenta se não a executou.
2. Compare o diff para confirmar que não houve mudanças fora do escopo e que nenhuma alteração de código/schema foi incluída sem autorização.
3. Informe arquivo(s) alterado(s), principais decisões de representação, divergências identificadas e decisões que aguardam aprovação. Diferencie o estado proposto no diagrama do que já está implementado.
