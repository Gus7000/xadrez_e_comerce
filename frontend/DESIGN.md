# Gambito Store — padrão de design da loja (área do cliente)

> Status: **proposta da Etapa 0**, para revisão. Nada aqui foi aplicado às telas ainda; a rota
> `/estilo` (só em desenvolvimento) mostra os componentes deste documento funcionando.
>
> Escopo: tudo o que o cliente vê (`/catalogo`, `/conta/**`, `/acesso`, carrinho, checkout, 404).
> A área administrativa (`/admin/**`) continua com "Walnut & Paper" (`src/styles.css`) e **não**
> usa estes tokens: eles só valem dentro de um elemento com a classe `.gb-loja`.

## 1. Ideia

**Uma sala de clube depois do expediente.** Madeira escura, latão polido, o tabuleiro sob uma
luz quente e baixa. A loja é editorial e silenciosa: poucas palavras, muito respiro, fotografia
grande, números romanos marcando a sequência das seções. Clássica no tom, precisa na
interface. O movimento lembra o de uma peça sendo deslizada: começa decidido e assenta devagar.

Três princípios:

1. **Silêncio antes do lance.** O espaço vazio é o separador principal; linhas só quando ajudam
   a ler.
2. **Latão é luz.** O acento dourado aparece pouco e só onde há uma ação ou um destaque real.
3. **Nada de teatro na hora de comprar.** Efeitos ficam nas seções editoriais. Filtros,
   carrinho, checkout e conta são diretos, rápidos e previsíveis.

## 2. Cores

Nenhuma cor nova. Os valores vêm de duas fontes que o projeto já tem:

- **Noite**: a paleta do storefront (`design/stitch/heritage_chess_boutique/DESIGN.md`), que hoje
  está copiada no `:host` do `cliente-layout.ts`;
- **Papel**: os tokens `--gb-*` do admin (`src/styles.css`, "Walnut & Paper"), usados nas seções
  claras da loja (manifesto, citação, bloco de informações), como os trechos em creme da
  referência.

Os componentes usam **só os tokens semânticos** (`--gb-cor-*`). Quem troca o tema é a classe da
seção: `.gb-loja` (noite, padrão) ou `.gb-tema-papel` (claro). O mesmo botão funciona nos dois.

### 2.1 Tokens semânticos

| Token | Papel | Noite (`.gb-loja`) | Papel (`.gb-tema-papel`) |
|---|---|---|---|
| `--gb-cor-fundo` | fundo da página/seção | `#141218` | `#fcf9f8` (`--gb-paper`) |
| `--gb-cor-fundo-profundo` | rodapé, transição a partir da intro | `#0f0d13` | `#faf2ef` (`--gb-surface-low`) |
| `--gb-cor-superficie` | cards, gaveta, painéis | `#1d1b20` | `#ffffff` (`--gb-surface`) |
| `--gb-cor-superficie-2` | campos, itens aninhados, skeleton | `#2b292f` | `#f4ecea` (`--gb-surface-high`) |
| `--gb-cor-madeira` | detalhe "madeira nobre" (rodapé, faixa de selos) | `#322214` (`--gb-walnut`) | `#322214` |
| `--gb-cor-texto` | texto principal | `#e6e0e9` | `#1b1c1c` (`--gb-ink`) |
| `--gb-cor-texto-2` | texto secundário, descrições | `#cbc4d2` | `#4e453e` (`--gb-ink-2`) |
| `--gb-cor-texto-3` | metadados, legendas | `#948e9c` | `#4e453e` ¹ |
| `--gb-cor-linha` | divisórias decorativas | `#494551` | `#d2c4bb` (`--gb-line`) |
| `--gb-cor-linha-forte` | borda de campos e controles (≥ 3:1) | `#948e9c` | `#80756d` (`--gb-muted`) |
| `--gb-cor-acento` | latão: ação primária, destaque, foco | `#e7c365` | `#775a19` (`--gb-brass`) |
| `--gb-cor-acento-2` | latão no hover/pressionado | `#c9a74d` | `#322214` (`--gb-walnut`) ² |
| `--gb-cor-sobre-acento` | texto sobre o latão | `#3e2e00` | `#ffffff` |
| `--gb-cor-erro` | erro (texto, borda de campo) | `#ffb4ab` | `#ba1a1a` (`--gb-danger`) |
| `--gb-cor-sucesso` | sucesso | ver 2.3 | `#2e6b3a` (`--gb-ok`) |
| `--gb-cor-aviso` | aviso | ver 2.3 | `#8a5a00` (`--gb-warn`) |
| `--gb-cor-info` | informação | ver 2.3 | `#2f5d8a` (`--gb-info`) |
| `--gb-cor-veu` | fundo de overlays (menu, gaveta) | `rgb(15 13 19 / .72)` | idem |

¹ `#80756d` sobre o papel dá 4,3:1 e reprova AA em texto normal; no papel, metadado usa `#4e453e`.
² No papel, o hover do botão primário escurece do latão para a nogueira (branco sobre `#322214`:
14,6:1). Nenhum hex novo foi criado.

A troca de cor de toda a paleta **noite** para tons de nogueira (`#322214` como fundo) foi
avaliada e descartada: os cinzas do Heritage funcionam melhor atrás de fotos de madeira e latão
(a madeira da foto não "some" no fundo). A nogueira fica como acento de superfície.

### 2.2 Contraste (WCAG 2.2, calculado)

| Par | Razão | Uso permitido |
|---|---|---|
| texto `#e6e0e9` / fundo `#141218` | 14,3 | qualquer texto |
| texto-2 `#cbc4d2` / fundo | 10,9 | qualquer texto |
| texto-3 `#948e9c` / fundo | 5,9 | texto ≥ 12px |
| texto-3 / superfície-2 `#2b292f` | 4,5 | limite: só ≥ 14px |
| acento `#e7c365` / fundo | 11,0 | texto, ícones, bordas, foco |
| sobre-acento `#3e2e00` / acento | 7,8 | rótulo do botão primário |
| sobre-acento / acento-2 `#c9a74d` | 5,7 | botão primário em hover |
| erro `#ffb4ab` / fundo | 11,0 | mensagens de erro |
| linha `#494551` / fundo | 2,0 | **só decorativa**, nunca borda de campo |
| linha-forte `#948e9c` / fundo | 5,9 | borda de campo, checkbox, chip |
| tinta `#1b1c1c` / papel `#fcf9f8` | 16,3 | qualquer texto |
| latão `#775a19` / papel | 6,1 | texto, botão (branco sobre latão: 6,1) |
| sucesso/aviso/perigo/info / papel | 5,7–6,6 | texto de status |

### 2.3 Estados (erro, sucesso, aviso) no fundo escuro

`#2e6b3a`, `#8a5a00`, `#ba1a1a` e `#2f5d8a` sobre `#141218` ficam entre 2,7 e 3,1: **reprovam**.
Regra:

- **Erro** no escuro usa `#ffb4ab` (já existe no projeto).
- **Sucesso, aviso e informação** no escuro: texto em `--gb-cor-texto`, ícone e filete lateral de
  2px em `--gb-cor-acento`, e a palavra do estado escrita ("Pedido confirmado", "Atenção").
  O significado nunca depende só da cor.
- Chips de status de pedido seguem a mesma regra: rótulo por extenso + ícone.

## 3. Tipografia

As duas famílias já carregadas em `index.html`. **Muda uma coisa:** incluir o itálico 400 da
EB Garamond (`ital,wght@0,400;0,500;0,600;1,400`) para a "palavra em latão" dos títulos.

| Token | Família | Uso |
|---|---|---|
| `--gb-fonte-serifa` | EB Garamond (`var(--gb-serif)`) | títulos, nomes de produto, números editoriais (I / III, 01), citações |
| `--gb-fonte-sans` | Hanken Grotesk (`var(--gb-sans)`) | interface, texto corrido, preços, rótulos, formulários |

### 3.1 Escala

Tamanhos fluidos (`clamp`) entre 390px e 1440px de largura.

**Telas largas (> 1440px):** a loja inteira cresce junto, sem mudar a composição. A fonte raiz
de `html.gb-loja-pagina` vai de 16px em 1440px até 20px em 2560px (`clamp(100%, 0.6786rem +
0.3571vw, 125%)`, em % para respeitar a fonte do navegador) e para aí. Como tipografia,
espaços (`--gb-esp-*`, `--gb-secao-y`, `--gb-margem`, `--gb-calha`) e `--gb-largura-max` são em
`rem`, tudo escala na mesma proporção: em 2560px o conteúdo tem 1600px e o corpo, 20px.
Larguras fixas de colunas (resumo do checkout, menu da conta) também vão em `rem`. Exceção:
`--gb-topo` continua em px, porque a intro 3D reserva exatamente essa altura.

| Token | Tamanho | Peso | Entrelinha | Espaçamento | Família | Uso |
|---|---|---|---|---|---|---|
| `--gb-fs-display` | 44 → 88px | 400 | 1.0 | −0,01em | serifa | título da seção editorial pós-intro |
| `--gb-fs-h1` | 36 → 56px | 400 | 1.05 | −0,005em | serifa | título de página |
| `--gb-fs-h2` | 28 → 40px | 400 | 1.15 | 0 | serifa | título de seção |
| `--gb-fs-h3` | 24px | 500 | 1.25 | 0 | serifa | nome do produto no card, blocos |
| `--gb-fs-h4` | 20px | 500 | 1.3 | 0 | serifa | subtítulos, resumo do pedido |
| `--gb-fs-citacao` | 28 → 44px | 400 itálico | 1.2 | 0 | serifa | faixa de citação |
| `--gb-fs-corpo-g` | 18px | 400 | 1.6 | 0 | sans | parágrafo de abertura (lead) |
| `--gb-fs-corpo` | 16px | 400 | 1.6 | 0 | sans | texto corrido, campos |
| `--gb-fs-pequeno` | 14px | 400/500 | 1.5 | 0 | sans | metadados, ajuda de campo, legendas |
| `--gb-fs-rotulo` | 12px | 600 | 1.2 | 0,16em, CAIXA ALTA | sans | rótulos ("sobretítulos"), botões, navegação |
| `--gb-fs-preco` | 18px (card) / 28px (detalhe) | 600 | 1.2 | 0 | sans, `tabular-nums` | preço |

Regras:

- **Nada abaixo de 12px.** O placeholder de 11px do catálogo atual sai.
- Títulos: no máximo **uma** palavra em itálico latão por título (`<em>`), e nem todo título tem.
- Rótulo em caixa alta só até ~4 palavras; frase inteira em caixa alta, nunca.
- Medida do texto corrido: `--gb-largura-texto: 62ch`.
- Acentos do pt-BR: entrelinha mínima 1.2 em botões e campos para não cortar "Ç", "Ã".

## 4. Espaçamento e grid

| Token | Valor |
|---|---|
| `--gb-esp-1` … `--gb-esp-10` | 4, 8, 12, 16, 24, 32, 48, 64, 96, 128px (em `rem`: 0.25 … 8rem) |
| `--gb-secao-y` | `clamp(64px, 9vw, 144px)` (respiro vertical entre seções) |
| `--gb-largura-max` | 80rem: 1280px até 1440px de tela, 1600px em 2560px (conteúdo) |
| `--gb-largura-texto` | 62ch |
| `--gb-margem` | 20px (< 768) · 40px (768–1023) · 64px (≥ 1024) |
| `--gb-calha` | 16px (< 768) · 24px (≥ 768) |
| `--gb-topo` | 76px · 68px (≤ 640): altura do header, a mesma que a intro 3D reserva |
| `--gb-raio-1` | 2px: botões, campos, chips, tags |
| `--gb-raio-2` | 4px: cards |
| `--gb-raio-3` | 8px: gaveta, menu, diálogos |
| `--gb-raio-cheio` | 999px: avatar, contador do carrinho |

Grid: 4 colunas (< 768), 8 (768–1023), 12 (≥ 1024). Grade de produtos: 1 · 2 · 3 colunas (4 a
partir de 1440 quando houver mais de 8 itens). **Sem sombras**: profundidade é tom de superfície
+ linha, como no Heritage. Overlays usam `--gb-cor-veu` + `backdrop-filter: blur(8px)`.

Breakpoints (os de `heritage_chess_boutique`): `< 768` mobile, `768–1023` tablet, `≥ 1024`
desktop, `≥ 1440` desktop largo.

## 5. Botões — componente `gbBotao`

**Um único componente**: `button[gbBotao]` e `a[gbBotao]` (`src/app/shared/ui/botao.ts`). Fica no
elemento nativo, então foco, teclado e semântica de link/botão continuam os do navegador.
**É proibido** botão com estilo próprio na área do cliente (Material `mat-*-button` incluído).

```html
<button gbBotao type="submit">Adicionar ao carrinho</button>
<a gbBotao variante="secundario" routerLink="/catalogo">Ver a coleção</a>
<button gbBotao variante="texto" tamanho="p" [carregando]="salvando()">Salvar</button>
<button gbBotao variante="texto" somenteIcone aria-label="Fechar"><mat-icon>close</mat-icon></button>
```

| | Primário | Secundário | Texto/link |
|---|---|---|---|
| Uso | 1 por tela/bloco: comprar, confirmar, avançar | alternativa: "Ver detalhes", "Voltar ao catálogo" | ações terciárias, links com seta, ícones |
| Repouso | fundo acento, texto sobre-acento | contorno 1px acento, fundo transparente, texto acento | sem fundo, texto acento, filete 1px por baixo |
| Hover (só `hover:hover`) | fundo acento-2, seta desliza 4px | fundo acento a 8% | filete cresce da esquerda (`scaleX`) |
| Foco (`:focus-visible`) | anel 2px acento, afastado 3px | idem | idem |
| Ativo | desce 1px | desce 1px | — |
| Desabilitado | fundo superfície-2, texto texto-3, `cursor: not-allowed` | contorno linha | texto texto-3 |
| Carregando | spinner 16px no lugar do ícone, texto mantido, `aria-busy`, clique bloqueado, largura não muda | idem | idem |

Tamanhos: **`m`** (padrão) 48px de altura, padding 0 24px, rótulo 13px; **`p`** 36px, padding
0 16px, rótulo 12px. `somenteIcone` deixa o botão quadrado (48 ou 36) e **exige** `aria-label`.
Rótulo em caixa alta (`--gb-fs-rotulo`). Raio 2px. Ícone sempre à direita para "ir" (seta) e à
esquerda para o resto. Em `<a>` desabilitado: `aria-disabled="true"` e `tabindex="-1"`.

**Confirmação inline** — classes `.gb-confirmacao` + `.gb-confirmacao-acoes` (`src/loja.scss`), para
ações que pedem confirmação sem abrir diálogo ("Criar novo pedido" com carrinho cheio, excluir a
própria avaliação). Pergunta em `<p>` + botões: o que confirma é o **primário**, o que desiste é o
**secundário**. Lado a lado no desktop; abaixo de 768px, empilhados e com a largura toda. O grupo
tem `role="group"` + `aria-labelledby` (a pergunta) + `tabindex="-1"` e recebe o foco ao abrir; Esc
e o botão de desistir fecham e devolvem o foco ao botão que abriu.

## 6. Formulários

- **Campos de formulário** (endereço, perfil, checkout, cupom): `mat-form-field appearance="outline"`
  (o Material já é usado em `enderecos-cliente`). O tema da loja (`src/loja.scss`) ajusta:
  contorno `--gb-cor-linha-forte`, foco `--gb-cor-acento` 2px, raio 2px, rótulo sempre visível,
  erro `--gb-cor-erro`. Placeholder nunca substitui o rótulo.
- **Campo de linha** (busca do header e busca do catálogo): `input.gb-campo-linha`, só a linha de
  baixo, ícone de lupa à esquerda, botão de limpar à direita, 16px (evita o zoom do iOS).
- **Select**: `mat-select` (substitui os `<select>` nativos do catálogo, que hoje herdam o visual do
  sistema operacional).
- **Checkbox e rádio**: `mat-checkbox` / `mat-radio-button` com o latão como cor de seleção; área de
  toque de 48px.
- **Chip de filtro** — componente `gb-chip`: dois modos.
  - `selecionavel`: `<button aria-pressed>`; selecionado = fundo acento a 12% + contorno acento + ✓.
  - `removivel`: chip de filtro ativo com "×" (`aria-label="Remover filtro: Madeira"`).
- **Faixa de preço**: dois `mat-form-field` numéricos (mín./máx.) com prefixo R$. Sem slider (o
  slider do Material é ruim de usar por teclado em faixas de preço curtas).
- **Mensagens**: erro do campo com `mat-error` (texto + ícone, ligado por `aria-describedby`);
  erro do formulário/servidor com `gb-aviso tipo="erro"` (`role="alert"`) no topo do formulário,
  com o texto vindo de `core/http-erro.ts`.

## 7. Produto: card, tags, preço, estoque

**Card de produto** — componente `gb-card-produto` (recebe um `JogoCliente`):

- Foto sem padding, proporção **4:5** (vertical, editorial), raio 4px, fundo superfície-2.
- Imagem do `imagemPrincipalUrl` via `imagemUrl` (sempre do backend; nada de foto estática).
  No hover (`hover:hover` e `pointer:fine`), cruza para a **segunda foto** da `galeria` se houver.
- Sem foto: o peão da logo (`app-logo variant="icone"`) em latão a 40% + "Foto em breve" em
  texto-3. Corrige o `<mat-icon>chess</mat-icon>` atual, que não existe na fonte Material Icons
  e aparece vazio.
- Abaixo da foto: **rótulo** (material do tabuleiro · relógio) → **nome** (h3 serifa) →
  **preço**. A descrição não aparece no card (hoje é cortada com altura fixa de 44px).
- Favorito: `gbBotao variante="texto" somenteIcone` no canto da foto, sempre visível (touch não tem
  hover). Para visitante: leva ao login, em vez de sumir.
- O card inteiro é um link (o nome é o `<a>`, com a área estendida por pseudo-elemento); o
  favorito fica fora do link.

**Tag** — componente `gb-tag`: rótulo 12px caixa alta, contorno 1px linha-forte, raio 2px.
Variantes `neutra` e `acento`. Usos: material ("Madeira"), relógio ("Relógio digital"), status de
pedido (com ícone).

**Preço** — componente `gb-preco`: `currency:'BRL'` com o `LOCALE_ID` pt-BR que já existe,
Hanken 600 `tabular-nums`. Mostra **só o que a API devolve** (`preco`, `subtotal`, `desconto`,
`frete`, `taxas`, `valorTotal`). Nunca soma nem estima no front.

**Estoque/disponibilidade**: o modelo tem `estoqueDisponivel`, mas o
`JogoXadrezClienteResponseDTO` **não expõe**. Sem selo de estoque até o backend expor (ver a
tabela de filtros).

**Avaliações** — componente `gb-estrelas` (`shared/ui/estrelas.ts`), só `mat-icon` + CSS:

- Cor: estrela cheia em `--gb-cor-acento` (latão), vazia em `--gb-cor-linha-forte` (contorno de
  controle, ≥ 3:1). Na área admin cai nos equivalentes `--gb-brass`/`--gb-muted`. Nunca cor fixa.
- **Exibição** (`[valor]="4.5"`, tamanhos `p`/`m`/`g`): arredonda para meia estrela; `role="img"` com
  `aria-label` "4,5 de 5 estrelas".
- **Entrada** (`modo="entrada"` + `formControlName`): rádios nativos num `role="radiogroup"` rotulado
  (`rotuloId`), alvo de 48px, setas/Home/End, foco visível da loja e rótulo por nota ("4 estrelas:
  Muito bom"). Erro embaixo, em `--gb-cor-erro`, ligado por `descricaoId`.
- Card: estrelas `p` + "(12)" abaixo do nome, **só se houver avaliações** (sem avaliações não mostra
  nada). Os números vêm do backend (`mediaAvaliacoes`, `totalAvaliacoes`); nada inventado.
- Seção "Avaliações" do detalhe: **sempre presente**, mesmo sem avaliações (o título fica fora do `@defer`;
  o placeholder é o esqueleto do resumo). Desktop em duas colunas (resumo | ordenação + lista), uma só abaixo
  de 768px. Sem avaliações, o resumo mantém a estrutura zerada (estrelas vazias, "0 avaliações", 5 barras em
  0, sem média) e a lista vira o estado vazio com a ação do caso: "Entre para avaliar", a regra da compra
  entregue ou o formulário "Seja o primeiro a avaliar". Cada barra tem texto acessível ("5 estrelas: 8 avaliações").
- Seção "Avaliações" do detalhe: campos no padrão dos formulários (seção 6: `mat-form-field`
  outline com `mat-select` para a ordenação e `textarea matInput` com contador em `mat-hint`).

## 8. Ícones

Um único conjunto: **Material Icons** (a fonte que o `index.html` já carrega, via `mat-icon`).
Sem segundo pacote, sem SVG solto (a exceção é o peão da logo).

| Classe | Tamanho | Uso |
|---|---|---|
| `gb-icone-p` | 18px | dentro de botões `p`, tags, chips |
| `gb-icone-m` | 20px | botões `m`, campos, listas |
| `gb-icone-g` | 24px | header, ações só com ícone |

A fonte é preenchida (sem controle de traço); para manter o peso visual leve, ícones ficam em
`--gb-cor-texto-2` e só viram latão quando indicam ação ou seleção. Ícone decorativo leva
`aria-hidden="true"`; ícone sozinho num botão exige `aria-label` no botão. Os nomes usados
precisam existir na fonte clássica (`chess` não existe: usar o peão da logo).

## 9. Movimento

### 9.1 Tokens

| Token | Valor | Uso |
|---|---|---|
| `--gb-dur-1` | 150ms | cor, foco, pressionar |
| `--gb-dur-2` | 300ms | hover, chips, header sólido |
| `--gb-dur-3` | 600ms | gaveta, menu, troca de foto do card |
| `--gb-dur-4` | 1200ms | revelar ao rolar, máscara de imagem, painéis |
| `--gb-curva-saida` | `cubic-bezier(.19, 1, .22, 1)` | entradas (começa rápido, assenta devagar) |
| `--gb-curva-suave` | `cubic-bezier(.2, .7, .2, 1)` | hover, textos |
| `--gb-curva-cortina` | `cubic-bezier(.77, 0, .18, 1)` | menu em tela cheia, painéis I/III |

### 9.2 Catálogo de efeitos permitidos

| Efeito | Como | Onde | Movimento reduzido |
|---|---|---|---|
| **Revelar ao rolar** | diretiva `gbRevelar`: `opacity` 0→1 + `translateY(24px)`→0, `--gb-dur-4`, `--gb-curva-saida`, uma vez (IntersectionObserver, `threshold .15`). Cascata de 80ms, no máximo 6 itens. | títulos e textos das seções editoriais; cards da grade | aparece direto, sem transição |
| **Máscara de imagem** | `gbRevelar="mascara"`: `clip-path: inset(100% 0 0 0)`→`inset(0)` + foto `scale(1.08)`→1 | fotos editoriais grandes, foto do card na 1ª aparição | aparece direto |
| **Parallax leve** | CSS `animation-timeline: view()` dentro de `@supports`; foto desloca no máx. ±6% dentro da moldura com `overflow: hidden`. Sem JS. | só fotos editoriais (seção pós-intro, painéis, faixa). **Nunca** em foto de produto. | desligado |
| **Faixa arrastável** | componente `gb-faixa`: rolagem horizontal nativa com `scroll-snap` (proximidade); arrastar com o mouse (só `pointerType === 'mouse'`); setas ←/→ quando focada; botões anterior/próximo; rótulo "Arraste" no desktop. Touch usa o gesto nativo. | ambientes ("Onde se joga") | rolagem sem `smooth` |
| **Transição de página** | View Transitions do router (`withViewTransitions`), *cross-fade* de 300ms; foto do card → foto do detalhe com `view-transition-name`. Navegador sem suporte: troca normal. | navegação entre telas da loja | desligada (`skipTransition`) |
| **Hover dos cards** | foto `scale(1.04)` em `--gb-dur-4`; cruza para a 2ª foto em `--gb-dur-3`; filete sob o nome | grade, favoritos, relacionados | sem escala; troca de foto instantânea |
| **Header** | transparente → sólido (`--gb-cor-fundo` a 94% + `backdrop-filter` + filete 1px acento) em `--gb-dur-2`, disparado por um sentinela observado (IntersectionObserver), não por `scroll` | header da loja | troca sem transição |
| **Painéis I/III** | acordeão horizontal: o painel ativo cresce (`flex-grow`) em `--gb-dur-4` `--gb-curva-cortina`; os outros mostram o título na vertical. São `<button aria-expanded>`. Mobile: empilhados. | seção "três aberturas" | troca instantânea |
| **Menu mobile** | tela cheia, cortina de cima para baixo (`clip-path`) em `--gb-dur-3` `--gb-curva-cortina`; links entram em cascata de 60ms | menu | aparece direto |
| **Grão** | camada fixa com ruído SVG (`feTurbulence`) estático, opacidade 5%, `pointer-events: none`, `aria-hidden` | fundo das seções noite | igual (é estático) |

Regras gerais:

- Só se anima `opacity`, `transform` e `clip-path` (e `flex-grow` nos painéis).
- Um efeito por elemento. Nada pisca, nada se repete em loop (a única exceção é o indicador
  "role para baixo", que para depois de 3 ciclos).
- Telas de tarefa (carrinho, checkout, conta, formulários) só usam transição de página,
  hover e foco. Revelar e parallax ficam fora delas.
- `@media (prefers-reduced-motion: reduce)` zera as durações via tokens
  (`--gb-dur-*: 0.01ms`) e as diretivas checam `matchMedia` antes de observar.
- Hover só dentro de `@media (hover: hover) and (pointer: fine)`. **Sem cursor personalizado.**
- GSAP continua só no chunk da intro; os efeitos acima são CSS + IntersectionObserver.

### 9.3 Fotos editoriais

Fotos de ambiente (seção pós-intro, painéis "Três aberturas", faixa "Onde se joga") moram em
`public/editorial/`, em WebP, no máximo ~200 KB cada, sempre em **2 larguras** (`srcset` + `sizes`).
Os dados e os créditos ficam em `cliente/catalogo/editorial.ts`; licenças em `docs/CREDITOS-IMAGENS.md`.

- Classe `.gb-foto-editorial`: `object-fit: cover` + filtro uniforme `--gb-filtro-editorial`
  (um pouco mais escuro e quente). **Foto de produto nunca recebe filtro**: ela mostra o item como é.
- `loading="lazy"` em todas, menos a primeira que aparece (a foto larga logo depois da intro).
- Texto sobre foto (painéis) só com véu de `--gb-cor-fundo` por baixo, para manter contraste AA.
- Crédito curto (autor · licença) visível junto da foto, em `--gb-fs-pequeno` e `--gb-cor-texto-3`.
- Fotos de produto não vão para `public/`: vêm do backend (`scripts/seed-imagens.sh` no dev).

## 10. Componentes de apoio

| Componente | Para quê |
|---|---|
| `gb-titulo-secao` | sobretítulo (rótulo) + número opcional ("II / III") + título h1/h2/h3. Substitui os `.eyebrow` + `h1` copiados em 5 telas. |
| `gb-aviso` | mensagem em bloco: `erro` (`role="alert"`), `sucesso`, `aviso`, `info` (`role="status"`). |
| `gb-estado` | estado vazio / erro de carregamento, com ícone, título curto, texto e uma ação (`gbBotao`). |
| `gb-esqueleto` | bloco de carregamento (skeleton) com brilho lento; estático com movimento reduzido. |

## 11. Tom de voz

Português do Brasil, você, frases curtas. Elegante sem ser solene. Metáfora de xadrez **no máximo
uma por tela**, e nunca em mensagem de erro ou em texto de pagamento.

| Situação | Sim | Não |
|---|---|---|
| Título de seção | "Peças com presença." | "Os MELHORES jogos de xadrez do Brasil!!" |
| Botão | "Adicionar ao carrinho", "Ver o conjunto" | "Clique aqui", "Comprar já!" |
| Vazio (carrinho) | "Seu carrinho está vazio. Que tal começar pela coleção?" | "Ops! Nada por aqui 😢" |
| Vazio (filtros) | "Nenhum conjunto com esses filtros." + "Limpar filtros" | "Xeque-mate! Não achamos nada." |
| Erro de carga | "Não foi possível carregar o catálogo. Tente de novo." | "Erro 500" |
| Erro de campo | "Informe um CEP válido." | "CEP inválido!!!" |
| Sucesso | "Pedido confirmado." | "Parabéns, que jogada de mestre!" |
| Metáfora boa (moderada) | "Sua próxima abertura começa aqui." (seção editorial) | metáfora em toda frase |

Sem emoji. Números de seção em romanos ("I / III"). Preços sempre com "R$" via pipe.
**Nada de conteúdo inventado que pareça dado da loja** (prêmios, prazos, "feito à mão",
avaliações, "frete grátis"): só o que o backend e o negócio confirmam.

## 12. Tradução da referência (selvafragrances.com → Gambito)

| Na referência | Na Gambito |
|---|---|
| Header transparente sobre o vídeo; ao rolar, some (`translateY(-132px)`) e fica só um botão redondo de menu flutuante | Transparente sobre a intro; ao rolar, **fica sólido** com filete de latão e altura menor. Não some: o carrinho precisa estar sempre à mão. |
| Hero: rótulo condensado dourado, título serifado com uma palavra em itálico dourado, botão de contorno com seta | Seção editorial pós-intro: rótulo caixa alta, título `--gb-fs-display` com uma palavra em `<em>` latão, botão secundário "Ver a coleção →". Sem vídeo: a intro 3D já é o momento cinematográfico. |
| Manifesto em fundo creme, serifa centralizada, uma palavra dourada, última esmaecida | Bloco `.gb-tema-papel` curto, sem afirmações sobre a loja que o negócio não confirma. |
| Três cards altos com legenda sobre a foto e linha "preço · SCOPRI →" | Card 4:5 com legenda **abaixo** da foto (legibilidade AA sem depender do degradê), "Ver o conjunto →" em link de texto. |
| Painéis "I / III" que se expandem na horizontal com o título na vertical | "Três aberturas": **Casa** (sem relógio), **Clube** (relógio analógico), **Torneio** (relógio digital), cada uma com a contagem real e o link para o filtro. |
| Citação sobre foto escurecida com uma palavra em itálico dourado | Faixa de citação em serifa itálica, de autor de domínio público e com atribuição correta. |
| Faixa "Dimore private, hotel, yacht" que se arrasta, com legenda pequena em cada foto | `gb-faixa` "Onde se joga": calçada, parque, praça, café, com fotos editoriais licenciadas e crédito na legenda (seção 9.3). |
| Faixa de selos (frete, pagamentos, troca, origem) | Só o verdadeiro: formas de pagamento que a API aceita (Pix, boleto, crédito, débito; pagamento simulado) e "frete calculado no pedido". |
| Rodapé verde com colunas e linha legal | Rodapé `--gb-cor-madeira`, logo GAMB♟TO, colunas de navegação/atendimento, redes como `TODO`. |
| Partículas de poeira (canvas) e padrões em `plus-lighter` | Grão SVG estático (sem canvas, sem custo de CPU). |
| Durações longas (1,2–1,5s) com curvas expo; `clip-path` de 1,5s | Mesmas famílias de curva, 1,2s no máximo, e só nas seções editoriais. |
