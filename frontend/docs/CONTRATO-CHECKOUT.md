# Contrato do checkout (Etapa 3): como ficou implementado

São três mudanças no backend, mais as regras novas do `POST /me/pedidos`, do `PUT /me/perfil` e a nova tentativa de pagamento após recusa.
Tudo segue o padrão dos DTOs existentes: records em `DTO/`, erros em `ProblemDetails` com
`application/problem+json`. O front não calcula nenhum valor. Subtotal, desconto, frete, taxas e
total vêm sempre destas respostas.

> **Revisão (backend, 2026-12-09).** As diferenças em relação à versão anterior deste contrato
> estão marcadas com **[mudou]**. O motivo de cada uma está no fim, em "O que mudou e por quê".

## Status de erro (como os mappers fazem)

| Status | Quando | Corpo |
|---|---|---|
| **422 Validation Error** **[mudou]** | Bean Validation do corpo (`ConstraintViolationExceptionMapper`) | `detail` genérico + `errors[{field, message}]` |
| **400 Bad Request** | Regra de negócio (`BadRequestException`), incluindo prazo de pagamento expirado | mensagem em `detail` |
| **404 Not Found** | Recurso inexistente | mensagem em `detail` |
| **409 Conflict** | CPF já usado por outra conta; pagamento já existe e não está RECUSADO | mensagem em `detail` |
| **401 / 403** | Sem sessão / sem papel `CLIENTE` | - |

O front mostra o `detail` ao usuário, como já faz com `mensagemErro()`. As mensagens são em
português e prontas para exibição. Nos erros por campo (422), o front usa `errors[].field`
(por exemplo `cpf`, `codigo`, `items`, `jogoId`, `quantidade`).

---

## 1. `estoqueDisponivel` no catálogo

Vale para `GET /cliente/jogo-xadrez`, `GET /cliente/jogo-xadrez/{id}` e as rotas `/find/*`.
O campo foi adicionado no fim do `JogoXadrezClienteResponseDTO`; os outros não mudaram:

```java
public record JogoXadrezClienteResponseDTO(
    Long id, String nome, double preco, String descricao,
    KitPecaClienteResponseDTO kitPeca, TabuleiroClienteResponseDTO tabuleiro,
    RelogioClienteResponseDTO relogio, String imagemPrincipalUrl,
    List<GaleriaImagemResponseDTO> galeria,
    Integer estoqueDisponivel        // NOVO: >= 0, o mesmo valor de JogoXadrez.estoqueDisponivel
) {}
```

- `0`: "Esgotado", e o botão "Adicionar ao carrinho" fica desabilitado.
- `1..3`: aparece "Últimas N unidades".
- A quantidade no carrinho é limitada a esse número.

O front só exibe o número. Quem decide se a compra é possível é a prévia e o `POST /me/pedidos`.
O estoque já está baixado pelos pedidos em aberto (veja "Modelo de estoque").

**[mudou]** O admin agora pode cadastrar estoque `0` (`@PositiveOrZero` no `JogoXadrezRequestDTO`,
mensagem "O estoque não pode ser negativo"). É assim que um conjunto fica "Esgotado".

### 1.1 `mediaAvaliacoes` e `totalAvaliacoes` no catálogo **[novo]**

Mesmas rotas (`GET /cliente/jogo-xadrez`, `/{id}` e `/find/*`). Dois campos no **fim** do
`JogoXadrezClienteResponseDTO`, depois de `estoqueDisponivel`; os outros não mudaram:

```java
    Integer estoqueDisponivel,
    BigDecimal mediaAvaliacoes,      // NOVO: 1 casa decimal (4.5), ou null sem avaliações
    long totalAvaliacoes             // NOVO: 0 sem avaliações
```

- Calculados numa única consulta agregada para a lista inteira (sem N+1).
- O card mostra estrelas + "(12)" só quando `totalAvaliacoes > 0`; sem avaliações não mostra nada.
- No front os dois são opcionais em `JogoCliente` (respostas antigas não os têm).
- A lista de desejos usa o DTO simples (`JogoXadrezSimplesResponseDTO`) e não traz esses campos.
- Rotas das avaliações e regras (compra verificada, 403/409/422): `backend/README.md`,
  seção "Avaliações de produtos".

Este endpoint não tem erros novos.

---

## 2. Validação de cupom: `POST /me/cupons/validar` (role CLIENTE)

```java
public record CupomValidacaoRequestDTO(
    @NotBlank(message = "codigo é obrigatório")
    @Size(max = 100, message = "codigo deve ter no máximo 100 caracteres")
    String codigo,
    @NotEmpty(message = "items não pode ser vazio")
    List<@Valid PedidoItemRequestDTO> items     // o mesmo DTO de POST /me/pedidos
) {}

public record CupomValidacaoResponseDTO(
    String codigo,
    TipoCupomDesconto tipo,          // FIXO | PERCENTUAL | FRETEGRATIS   [mudou: inclui FRETEGRATIS]
    BigDecimal valor,                // valor configurado no cupom (R$ ou %)
    BigDecimal desconto,             // desconto calculado para estes items, em R$ (0.00 no FRETEGRATIS)
    Boolean freteGratis,             // true quando tipo = FRETEGRATIS
    LocalDate dataValidade           // pode ser null; formato "aaaa-MM-dd"
) {}
```

Respostas:

- **200** com `CupomValidacaoResponseDTO`.
- **422** **[mudou]**: `codigo` vazio, ou `items` vazio/inválido, com `errors[]`.
- **400**: o cupom existe mas não vale. Uma mensagem por motivo, em `detail`. **[mudou]** Os textos
  são os que o `POST /me/pedidos` já usava:
  - "Cupom inativo"
  - "Cupom expirado"
  - "Cupom esgotado" (atingiu `usoMaximo`)
  - "Você já utilizou este cupom" (cupom `porUsuario` usado num pedido do cliente que está em
    andamento ou concluído)
- **404**: "Cupom não encontrado."
- **404**: "Jogo não encontrado" (um `jogoId` dos items não existe).

O endpoint não grava nada e não incrementa `usosRealizados`. A regra é a mesma do `POST /me/pedidos`,
num único método do service (`PedidoService.calcular`).

Exemplo:

```http
POST /me/cupons/validar
{ "codigo": "CUPOM_PERCENT_15", "items": [ { "jogoId": 1, "quantidade": 2 } ] }

200
{ "codigo": "CUPOM_PERCENT_15", "tipo": "PERCENTUAL", "valor": 15.00, "desconto": 134.97,
  "freteGratis": false, "dataValidade": "2026-12-31" }
```

---

## 3. Prévia do pedido: `POST /me/pedidos/previa` (role CLIENTE)

**Corpo:** o mesmo `MePedidoRequestDTO` de `POST /me/pedidos`:

```java
public record MePedidoRequestDTO(
    @NotEmpty(message = "items não pode ser vazio")
    List<@Valid PedidoItemRequestDTO> items,   // { jogoId, quantidade }
    Long enderecoId,                           // opcional na prévia; OBRIGATÓRIO no pedido [mudou: agora é exigido]
    String cupomCodigo                         // opcional
) {}
```

**Resposta 200:**

```java
public record PedidoPreviaResponseDTO(
    List<PedidoPreviaItemResponseDTO> items,   // um por linha do corpo, na mesma ordem
    BigDecimal subtotal, BigDecimal desconto, BigDecimal frete, BigDecimal taxas, BigDecimal valorTotal,
    CupomValidacaoResponseDTO cupom,           // null sem cupom
    Boolean cadastroCompleto,                  // o mesmo valor de GET /me
    List<String> pendencias                    // vazio = pode finalizar
) {}

public record PedidoPreviaItemResponseDTO(
    Long jogoId, String jogoNome,
    String imagemUrl,                          // mesmo formato de PedidoItemResponseDTO.imagemUrl
    Integer quantidade, BigDecimal precoUnitario, BigDecimal totalItem,
    Integer estoqueDisponivel
) {}
```

As `pendencias` têm textos fixos, que o front mostra como estão:

| Pendência | Quando |
|---|---|
| "Complete nome, CPF e telefone em Minha conta." | cadastro incompleto por falta de nome, CPF ou telefone |
| "Cadastre um endereço de entrega." | sem `enderecoId` e o cliente não tem nenhum endereço |
| "Escolha o endereço de entrega." | sem `enderecoId`, mas o cliente tem endereço |
| "{jogo}: só restam N unidades." / "{jogo}: só resta 1 unidade." / "{jogo}: esgotado." **[mudou: singular e zero]** | quantidade pedida (somando linhas do mesmo jogo) > estoque |

Pendência não é erro: a prévia continua respondendo 200 para o cliente ver os valores enquanto
resolve. O botão "Finalizar" só é habilitado com a lista vazia. O `POST /me/pedidos` recusa os
mesmos casos, com o **mesmo texto** em `detail`.

**Erros** (os mesmos do pedido real):

- **422** **[mudou]**: `items` vazio, `jogoId` nulo ou `quantidade < 1`, com `errors[]`.
- **400**: cupom que não vale, com as mensagens do item 2. **[mudou]** O cupom ruim é erro, não pendência.
- **404** "Cupom não encontrado." **[mudou: explícito]**
- **404** "Jogo não encontrado"; **404** "Endereço não encontrado".
- **400** "Endereço não pertence a este usuário" **[mudou: era 404]**.

A prévia não persiste pedido, não baixa estoque e não incrementa uso de cupom. Ela usa o mesmo
cálculo do `POST /me/pedidos`: frete de R$ 20,00 (zero com FRETEGRATIS), taxas de 5% sobre o
subtotal, desconto do cupom e arredondamento HALF_UP com 2 casas.

Exemplo:

```http
POST /me/pedidos/previa
{ "items": [ { "jogoId": 1, "quantidade": 2 }, { "jogoId": 3, "quantidade": 1 } ],
  "enderecoId": null, "cupomCodigo": "CUPOM_PERCENT_15" }

200
{ "items": [
    { "jogoId": 1, "jogoNome": "Jogo Clássico Madeira", "imagemUrl": "/imagens/7", "quantidade": 2,
      "precoUnitario": 449.90, "totalItem": 899.80, "estoqueDisponivel": 12 },
    { "jogoId": 3, "jogoNome": "Jogo Básico", "imagemUrl": null, "quantidade": 1,
      "precoUnitario": 299.90, "totalItem": 299.90, "estoqueDisponivel": 20 } ],
  "subtotal": 1199.70, "desconto": 179.96, "frete": 20.00, "taxas": 59.99, "valorTotal": 1099.73,
  "cupom": { "codigo": "CUPOM_PERCENT_15", "tipo": "PERCENTUAL", "valor": 15.00, "desconto": 179.96,
             "freteGratis": false, "dataValidade": "2026-12-31" },
  "cadastroCompleto": true,
  "pendencias": [ "Escolha o endereço de entrega." ] }
```

---

## 4. `POST /me/pedidos`: regras novas **[mudou]**

Agora o pedido real aplica exatamente as regras da prévia:

| Situação | Antes | Agora |
|---|---|---|
| `enderecoId` ausente | criava o pedido sem endereço | **400** "Escolha o endereço de entrega." |
| `cupomCodigo` inexistente | criava o pedido sem desconto, em silêncio | **404** "Cupom não encontrado." |
| quantidade > estoque | criava o pedido, sem conferir | **400** "{jogo}: só restam N unidades." (mesmo texto da pendência) |
| estoque | não era baixado | baixado na criação (veja abaixo) |

Os casos que já existiam continuam iguais: cadastro incompleto devolve **400** com texto simples,
`jogoId` inexistente devolve 404, e endereço de outro cliente devolve 400.

### Modelo de estoque

- **Baixa** na criação do pedido, na mesma transação, com um UPDATE condicional por jogo:
  `estoque = estoque - q where id = ? and estoque >= q`.
  - Linhas do mesmo jogo são somadas.
  - Os jogos são processados em ordem de id, o que evita deadlock.
  - Se não houver unidades, devolve 400 e nada é gravado.
  - O estoque nunca fica negativo, e duas compras simultâneas não vendem a mesma unidade.
- **Pagamento** aprovado ou recusado não mexe no estoque. O pedido recusado continua
  AGUARDANDO_PAGAMENTO e segura as unidades.
- **Expiração**: pedidos ainda em `AGUARDANDO_PAGAMENTO` são cancelados após 72 horas contadas
  da criação do pedido, inclusive quando não há pagamento ou ele está pendente/recusado. O job
  verifica o status atual e devolve o estoque uma única vez.
- O limite é fixo e não é renovado por uma nova tentativa. Tentativas e confirmações após o limite
  respondem **400** com "O prazo para pagamento deste pedido expirou.". O vencimento do boleto é
  calculado a partir do mesmo limite do pedido.
- **Devolução**, uma única vez, quando o pedido sai de AGUARDANDO_PAGAMENTO ou PAGO para:
  - CANCELADO: o cliente cancela antes de pagar.
  - ESTORNADO: o cliente cancela um pedido pago, ou o admin simula o estorno.
- Estorno de pedido já ENVIADO_PARA_ENTREGA ou ENTREGUE **não** devolve: a mercadoria saiu.
  Estorno repetido também não devolve de novo.

---

## 5. `PUT /me/perfil` **[mudou]**

O corpo é o mesmo `UsuarioPerfilUpdateDTO` (`nome`, `cpf`, `telefone`).

- **CPF válido**: a anotação reutilizável `@Cpf` confere os dígitos verificadores e rejeita
  sequências repetidas (`111.111.111-11` etc.). Ela aceita o CPF com ou sem pontuação. Se falhar,
  devolve **422** com `errors: [{ "field": "cpf", "message": "CPF inválido. Confira os 11 dígitos." }]`.
- **CPF gravado só com dígitos**: o `GET /me` devolve `"12345678909"`, e o front aplica a máscara.
- **CPF de outra conta**: devolve **409** com `detail` "Este CPF já está cadastrado em outra conta.".
  O backend confere antes de gravar, inclusive contra cadastros antigos gravados com pontuação, e
  também trata a violação do `unique` se duas contas gravarem ao mesmo tempo. Nesse caso o Keycloak
  não é chamado.
- **Keycloak depois do banco**: o nome só vai para o Keycloak depois de o banco aceitar a gravação.
  - Se o Keycloak falhar, devolve **502** com "Não foi possível atualizar seu perfil agora. Tente
    novamente em instantes." e o banco é desfeito.
  - Se o commit falhar depois da chamada ao Keycloak, o nome antigo é devolvido ao Keycloak.
- **200** sem corpo no sucesso (como antes).

---

## Fluxo no front (Etapa 3)

1. O carrinho local guarda só `{ jogoId, quantidade }[]`.
2. O checkout chama `POST /me/pedidos/previa` e mostra os valores e as `pendencias`.
3. "Aplicar cupom" chama `POST /me/cupons/validar` e depois refaz a prévia com `cupomCodigo`.
4. "Finalizar" chama `POST /me/pedidos` com o mesmo corpo, que agora exige `enderecoId`. Depois
   chama `POST /me/pedidos/{id}/pagamento` e limpa o carrinho local.
   `POST /me/pedidos/{id}/cancelar` não tem corpo e não exige `Content-Type`.
5. Erros de validação vêm como **422**; os demais (400/404/409) trazem a mensagem em `detail`.
6. Se o pagamento ficar `RECUSADO` e o pedido continuar `AGUARDANDO_PAGAMENTO`, o cliente pode
   escolher outra forma e repetir `POST /me/pedidos/{id}/pagamento`. A API substitui o pagamento
   recusado por uma nova tentativa `PENDENTE`, com novo identificador; o histórico recusado não é
   mantido, sem renovar o prazo de 72 horas. Para pedido ainda `AGUARDANDO_PAGAMENTO`, um pagamento
   existente que não esteja `RECUSADO` continua gerando **409**; pedidos fora desse status preservam
   o erro atual
   **400** ("Pedido não está em estado de aguardando pagamento").
   A simulação de confirmação e de recusa só aceita pagamento `PENDENTE` de pedido
   `AGUARDANDO_PAGAMENTO`; portanto, uma recusa não pode ser confirmada sem uma nova tentativa.

---

## O que mudou e por quê

1. **422 no lugar de "400 Validation Error".** O `ConstraintViolationExceptionMapper` do projeto
   devolve 422, conforme documentado em `backend/RFC7807.md` e verificado em 14 testes existentes.
   Mudar para 400 alteraria todas as rotas. Os endpoints novos seguem o padrão do projeto.
2. **Mensagens de cupom.** O texto agora é o que o `POST /me/pedidos` já usava, coberto por um
   teste existente. Como a regra fica num único método, a prévia, a validação e o pedido respondem
   igual (decisão 2a).
3. **Endereço de outro cliente responde 400.** É o comportamento atual do pedido real, e a prévia
   reutiliza o mesmo código.
4. **`tipo` inclui FRETEGRATIS.** O enum tem esse valor. Nele, `desconto` é 0.00 e `freteGratis`
   é `true`.
5. **POST /me/pedidos exige endereço, recusa cupom inexistente e confere/baixa o estoque.** Antes,
   o pedido real aceitava casos que a prévia bloquearia, e as duas precisam aplicar as mesmas regras.
6. **Pendência de estoque com singular e esgotado.** São textos mais naturais para 1 e 0 unidades.
7. **CPF normalizado para 11 dígitos.** Sem isso, o mesmo CPF com e sem pontuação passaria pelo
   `unique` e burlaria a checagem de duplicado.
8. **Nova tentativa após recusa.** Reutiliza o endpoint existente e substitui somente o pagamento
   `RECUSADO`; não altera o schema nem mantém histórico de tentativas.
