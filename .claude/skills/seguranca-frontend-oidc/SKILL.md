---
name: seguranca-frontend-oidc
description: Use whenever implementing, changing, or reviewing Angular OIDC/Keycloak authentication and session behavior, including login, logout, callbacks, Authorization Code with PKCE, guards, interceptors, token expiry, 401/403 handling, and organization or profile context selection. Apply it even when a frontend request describes a protected screen or session behavior without naming OIDC.
---

# Segurança OIDC no frontend Angular

Oriente integrações OIDC para autenticar o usuário com segurança e limitar o uso do access token. O frontend pode apresentar controles e manter um contexto de navegação; a API/backend é a autoridade final para autenticação, autorização, tenant e acesso a recursos.

## Antes de alterar a integração

1. Leia `frontend/AGENTS.md`, as instruções locais aplicáveis e a documentação do fluxo de autenticação. Examine configuração do provider, inicialização, callbacks, `AuthService`, guards, interceptors, rotas, tratamento de erro e testes.
2. Leia os valores OIDC já configurados no código/ambiente e compare com a configuração documentada do Keycloak. Não os imprima nem os replique desnecessariamente na resposta. Se estiverem ausentes ou conflitantes, peça os valores aprovados.
3. Identifique quais rotas e APIs realmente exigem token, como a sessão é mantida, como expiração/renovação é tratada e qual é o fluxo de seleção de organização/perfil. Não presuma que login, seleção de contexto ou visibilidade de um botão concedem permissão.
4. Preserve os padrões e a biblioteca OIDC existentes; não introduza outro provider, outro client ou um fluxo paralelo sem aprovação explícita.

## Fluxo OIDC e callback

- Use Authorization Code Flow com PKCE **S256** para aplicações públicas no navegador. Não use Implicit Flow nem client credentials no browser.
- O frontend é um cliente público: nunca inclua client secret, credencial de backend ou segredo compartilhado no código, bundle, configuração servida ao navegador, testes ou logs.
- Use a biblioteca OIDC existente para validar/processar o callback e gerir `state`, `nonce`, code verifier e troca de código. Não implemente a troca manualmente nem aceite callback sem validações do protocolo.
- Mantenha redirect URIs estritamente alinhadas aos valores cadastrados e aos ambientes aprovados. Não invente URLs, issuer, realm, client ID, scopes, endpoints ou configurações de redirect; não amplie origens permitidas para contornar erro.
- Implemente login/logout respeitando callback, rota de retorno e limpeza de estado sensível conforme as capacidades documentadas da biblioteca. Valide destinos de retorno para impedir redirects abertos; aceite somente destinos locais/aprovados.
- Não crie rotas de callback ou chamadas OIDC próprias se a biblioteca e o roteador já gerenciam o retorno.

## Tokens e armazenamento

- Mantenha o access token apenas onde for necessário e pelo menor tempo. Prefira o mecanismo de sessão em memória já adotado. Não migre tokens para `localStorage`, `sessionStorage`, IndexedDB, cookies legíveis por JavaScript ou estado persistente sem análise de risco e aprovação explícita.
- Nunca coloque tokens em URL, parâmetros, fragmentos após o processamento do callback, mensagens, telemetria, logs, analytics ou conteúdo renderizado. Não fixe tokens reais em código ou testes.
- Envie o access token somente no header `Authorization: Bearer` para a API confiável aprovada e apenas em requisições que realmente exigem autenticação. Não envie token para endpoints públicos, terceiros, imagens ou URLs arbitrárias.
- Restrinja a anexação do token por origem confiável e escopo de endpoint conforme configuração existente; não decida usando apenas correspondência parcial de string em URL. Não encaminhe credenciais em redirects ou para origens diferentes.
- Renove o token conforme a biblioteca e o fluxo aprovado; coordene chamadas concorrentes de refresh e trate falha de renovação sem loops ou uso de token vencido. Não registre o token nem seus segredos auxiliares ao diagnosticar falhas.

## Guards, autorização e contexto ativo

- Use guards para proteger navegação e oferecer UX apropriada, não como fronteira de segurança. O backend precisa validar token, papel, tenant e autorização de cada operação; o frontend nunca concede permissões por conta própria.
- Papéis/claims podem ser usados para apresentação coerente com a UX aprovada, mas não devem substituir a verificação do servidor nem ser mutáveis por estado local.
- Trate seleção de organização/tenant e perfil como contexto de interface até que a API confirme o acesso. Não construa autoridade a partir de `organizationId`, perfil, role ou tenant selecionado no browser.
- Se a API suportar contexto ativo, consulte o contrato aprovado para saber como enviá-lo e confirme que o backend verifica o vínculo e autorização. Não invente header, query param, endpoint, claim ou persistência de contexto.
- Mantenha isolamento entre contextos ao trocar organização/perfil: limpe ou recarregue dados em cache/estado que possam pertencer ao contexto anterior. Não permita que uma troca de contexto transforme dados de outro usuário/tenant em acessíveis.
- Preserve o fluxo e as permissões existentes em todas as rotas; ausência de token, papel ou contexto não deve falhar aberta.

## Expiração, logout e respostas 401/403

- Diferencie `401` (credencial ausente, inválida ou expirada) de `403` (credencial reconhecida sem autorização). Mostre a mensagem/ação adequada sem revelar detalhes internos ou dados de recursos.
- Para `401`, tente refresh somente conforme o mecanismo aprovado; se falhar, limpe estado sensível e inicie/solicite autenticação novamente sem loop infinito. Preserve a rota de retorno apenas se for local e segura.
- Para `403`, não tente trocar de papel, organização ou perfil automaticamente nem repita a requisição em loop. Informe acesso negado e mantenha o backend como decisão final.
- Em logout, invalide/limpe estado local e siga o endpoint/end-session do provider configurado pela biblioteca. Não invente endpoint de logout nem considere apenas esconder a tela como encerramento da sessão do IdP.
- Garanta que falhas de rede ou provider indisponível não sejam interpretadas como sessão autenticada ou autorização concedida.

## Decisões que exigem aprovação

- Não invente ou altere issuer, realm, client ID, scopes, redirect URIs, endpoints, roles, claims, audience, timeout de sessão ou estratégia de armazenamento.
- Não altere a configuração do Keycloak/IdP, backend, contratos de API ou política de autorização como parte de uma mudança frontend sem aprovação explícita separada.
- Não use credencial de backend no navegador, não enfraqueça PKCE/guards e não permita fallback que conceda acesso quando OIDC estiver indisponível.
- Quando a seleção de organização/perfil não tiver contrato ou política documentada, apresente a decisão pendente e aguarde aprovação antes de implementar o fluxo.

## Verificação e evidências

1. Teste login/callback, logout, rota protegida e retorno seguro; valide que o token não é enviado a endpoints públicos ou origens não aprovadas.
2. Cubra token válido, expiração/refresh, falha de renovação, `401`, `403`, provider indisponível e troca de contexto ativo quando aplicável. Verifique que dados/estado anterior não vazam entre contextos.
3. Inspecione bundle, configuração, logs e diff para garantir ausência de segredo/token e ausência de alteração não aprovada nos contratos ou na autoridade de autorização do backend.
4. Execute testes frontend focados e build pertinente (por exemplo, `cd frontend && npx ng test --watch=false` e `cd frontend && npm run build`). Registre os comandos e resultados realmente observados; não declare testes aprovados sem executá-los.
5. Ao concluir, resuma o fluxo alterado, configuração consultada sem expor valores sensíveis, limites de envio/armazenamento de token, resposta a 401/403, testes executados e decisões pendentes.
