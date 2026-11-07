---
name: ui-frontend
description: Use whenever creating, reviewing, or refining the visual layer of an Angular frontend, including screens, Angular Material/CDK components, tables, dialogs, forms, navigation, responsive layouts, accessibility, and visual states. Trigger for UI polish or usability work even when the user does not explicitly mention design or accessibility.
---

# UI do frontend Angular

Oriente a camada visual para que seja consistente, responsiva, acessível e clara em todos os estados da interface. Preserve a separação: esta skill trata apresentação e interação visual; não autoriza mudanças em regras de negócio, contratos da API ou fluxos de autorização.

## Antes de criar componentes ou estilos

1. Leia `frontend/AGENTS.md` e instruções aplicáveis do repositório. Identifique se a tela pertence ao admin, storefront ou outro contexto antes de escolher um estilo.
2. Examine telas e componentes semelhantes, componentes compartilhados, tokens, breakpoints, estilos Material/CDK e fluxos existentes. Reutilize padrões antes de criar componentes, CSS ou abstrações novos.
3. Consulte as referências visuais em `design/stitch/` quando aplicáveis. No admin, siga “Walnut & Paper” e os tokens `--gb-*`/classes `gb-*` em `frontend/src/styles.css`; no storefront, use os padrões aprovados em `design/stitch/heritage_chess_boutique/`. Não misture paletas ou regras entre áreas.
4. Entenda o fluxo atual e o contrato visualmente observável. Se uma tela parecer exigir novo endpoint, regra, campo, permissão ou mudança de navegação protegida, registre a lacuna e peça aprovação em vez de improvisar.

## Consistência visual e composição

- Use Angular Material/CDK e componentes compartilhados existentes para controles, overlays, navegação e interação. Evite substituir comportamentos acessíveis padrão ou criar equivalentes customizados sem necessidade.
- Respeite hierarquia de conteúdo, tipografia, espaçamento, cores, bordas, cantos e estados definidos pelo design system local. Prefira tokens a valores duplicados e evite CSS global quando o estilo puder ser local.
- Dê nomes claros a ações e títulos; mantenha textos de interface em pt-BR. Diferencie ação primária, secundária e destrutiva visual e semanticamente, sem depender apenas de cor ou ícone.
- Use tabelas para dados realmente tabulares. Inclua cabeçalhos, alinhamento e ações coerentes; em telas estreitas, permita rolagem horizontal controlada ou adote uma apresentação alternativa que preserve rótulos e relações entre dados. Não esconda informação ou ações essenciais no mobile.
- Em formulários, agrupe campos relacionados, mantenha labels persistentes, ajude a entender campos opcionais/obrigatórios e posicione mensagens perto do campo correspondente. Não use placeholder como único label.
- Em diálogos, forneça título e ação de fechamento claros, ordem de foco previsível, foco inicial adequado e retorno do foco ao elemento que abriu o diálogo. Ações destrutivas devem indicar claramente o efeito antes da confirmação.

## Responsividade: desktop, tablet e mobile

- Projete e verifique layouts em larguras de desktop, tablet e mobile usando breakpoints e padrões já adotados. Não otimize só para a viewport de desenvolvimento.
- Evite overflow da página, controles cortados, texto sobreposto, alvos pequenos e dependência exclusiva de hover. Use wrap, grid/flex responsivo e limites de largura compatíveis com o conteúdo.
- Priorize conteúdo e ações principais em telas pequenas; mantenha navegação, filtros, formulários e paginação utilizáveis sem remover silenciosamente funcionalidades.
- Para tabelas largas, torne a rolagem perceptível e localizada ou use uma alternativa responsiva com o mesmo conteúdo e ações disponíveis.
- Preserve zoom e aumento de fonte do navegador; não fixe alturas que cortem conteúdo ou mensagens.

## Acessibilidade e teclado

- Use elementos HTML semânticos e componentes acessíveis do Material/CDK. Associe labels aos campos, forneça nomes acessíveis a botões de ícone e descreva imagens informativas com texto alternativo; imagens decorativas devem ser ignoradas por tecnologias assistivas.
- Garanta operação por teclado para navegação e ações, ordem de tabulação lógica, foco sempre visível e sem armadilhas fora de overlays. Não use `tabindex` positivo para forçar uma ordem artificial.
- Mantenha contraste suficiente para texto, controles, estados e foco segundo critérios WCAG aplicáveis. Não comunique sucesso, erro, seleção ou estado apenas por cor; combine rótulo, ícone ou texto.
- Relacione mensagens de validação/erro ao campo, anuncie feedback assíncrono de maneira não intrusiva e preserve contexto após erro. Use regiões live apenas quando necessário para comunicar mudanças.
- Respeite movimento reduzido e evite animações que prejudiquem leitura, foco ou orientação.

## Estados visuais e prevenção de erros

- Represente explicitamente carregamento, sucesso, lista vazia e erro; mantenha mensagens acionáveis e coerentes com o padrão visual. Diferencie ausência legítima de dados de falha de carregamento.
- Use skeleton/spinner apenas quando apropriado ao padrão existente e evite transições que façam o conteúdo saltar ou ocultem por tempo indeterminado o resultado.
- Desabilite ou bloqueie uma ação enquanto sua operação estiver em andamento quando necessário para evitar duplicidade; informe visualmente o progresso e preserve feedback de teclado/leitor de tela.
- Mostre sucesso somente após confirmação real da operação. Em erros recuperáveis, explique o próximo passo e preserve dados inseridos pelo usuário sempre que seguro.
- Para operações destrutivas, peça confirmação conforme o padrão compartilhado e deixe consequência/objeto claros. Não crie ações destrutivas ou mudanças de fluxo que não estejam aprovadas.

## Limites de escopo

- Não modifique regras de negócio, cálculo, dados, DTOs, endpoints, contratos HTTP, autorização, roles, guards ou fluxo de sessão para satisfazer uma preferência visual.
- Não contorne permissões escondendo controles como substituto de autorização no servidor; a camada visual deve refletir controles e fluxos aprovados sem redefini-los.
- Não invente conteúdo ou estados de negócio para preencher o layout. Quando o contrato não fornece informação necessária, apresente a lacuna e solicite decisão.
- Não adicione dependências ou substitua componentes/layouts globais sem aprovação explícita e necessidade justificada.

## Verificação

1. Revise telas em larguras representativas e percorra os fluxos com teclado; verifique foco, labels, mensagens, contraste e que nenhuma ação importante desaparece.
2. Teste os estados de carregamento, vazio, erro e sucesso existentes ou adicionados, incluindo submissão repetida e validação visual dos formulários.
3. Execute testes e build frontend pertinentes (`cd frontend && npx ng test --watch=false` e `cd frontend && npm run build`, conforme o escopo). Não declare validação executada se não a realizou.
4. Resuma as telas/componentes/estilos afetados, padrões visuais reutilizados, verificações responsivas/acessíveis feitas, testes/build executados e limitações. Confirme se contratos de API e fluxos de autorização permaneceram inalterados.
