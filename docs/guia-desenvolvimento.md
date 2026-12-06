# Guia de desenvolvimento: catálogo Baroma Perfumaria

Guia para ajustar o site seção por seção. Cada seção diz onde mexer (HTML, CSS, JS), o que já está pronto, as mudanças mais comuns e o que conferir antes de dar por encerrado.

Para achar um trecho, procure pelo **seletor** (`class="hero"`, `.card__preco`…) em vez do número da linha, que muda a cada edição.

---

## 1. Visão geral

**O que é:** uma landing page de catálogo. O cliente vê os perfumes aqui e compra na Loja Integrada ou pelo WhatsApp. O site não tem carrinho nem checkout próprios.

**Stack:** HTML, CSS e JavaScript puros. Não tem build, framework nem dependência. A fonte vem do Google Fonts (Red Hat Display) e as fotos dos produtos vêm direto do CDN da Loja Integrada (`cdn.awsli.com.br`).

```
baroma-perfumaria/
├── index.html                  estrutura de todas as seções
├── assets/
│   ├── css/style.css           todo o visual (tokens de cor no topo)
│   └── js/
│       ├── app.js              filtros, busca, cards, modal, tema
│       └── produtos.js         GERADO pelo script, não editar à mão
├── branding/                   logos e favicons (versões claras e escuras)
├── scripts/
│   └── atualizar-catalogo.py   lê a loja e regenera produtos.js
└── docs/
    └── guia-desenvolvimento.md este arquivo
```

**Duas telas no mesmo `index.html`**, trocadas pelo endereço (rotas com `#`):

| Endereço | Tela | O que mostra |
|----------|------|--------------|
| `/` ou `#/` | **Home** (`data-tela="home"`) | hero e uma seção por categoria, cada uma com carrossel |
| `#/inspirados`, `#/importados`, `#/arabes`, `#/victorias`, `#/aura`, `#/casa` | **Categoria** (`data-tela="categoria"`) | grade completa da linha, com filtros, busca e ordenação |

Cada categoria tem um link próprio, que dá para mandar pelo WhatsApp ou colocar na bio do Instagram: `seusite.com.br/#/arabes`. Topo, rodapé, modal e WhatsApp flutuante são compartilhados pelas duas telas. A troca é feita pela função `rotear()` no `app.js`.

**Peças da página:**

| Seção | Tela | HTML | CSS (comentário-guia) | JS |
|-------|------|------|------------------------|----|
| Tela de abertura (loader) | ao abrir o site | `<div class="loader">` (logo após o `<body>`) | `/* Tela de abertura (loader) */` | `sairDoLoader()` |
| Topo (menu) | ambas | `<header class="topo">` | `/* Topo */` | tema |
| Hero | home | `<section class="hero">` | `/* Hero */` | nenhum |
| Seções de categoria (carrossel) | home | `<div id="categorias">` (preenchido pelo JS) | `/* Home: seções de categoria com carrossel */` | `desenharHome()`, `iniciarCarrosseis()`, `mover()` |
| Página da categoria | categoria | `<section class="catalogo">` | `/* Página da categoria */` e `/* Catálogo */` | `abrirCategoria()`, `desenharGrade()` e vizinhas |
| Modal de detalhe | ambas | `<dialog class="modal">` | `/* Modal de detalhes */` | `abrir()` |
| Rodapé | ambas | `<footer class="rodape">` | `/* Rodapé */` | ano e data de atualização |
| WhatsApp flutuante | ambas | `<a class="whats-flutuante">` | `/* WhatsApp flutuante */` | nenhum |

---

## 2. Rodar localmente

```bash
cd ~/workspaces/alefer-dev/baroma-perfumaria
python3 scripts/servidor.py
```

Abra `http://localhost:5500/`. O servidor desliga o cache do navegador, então depois de salvar uma alteração um F5 normal já mostra o resultado. Use esse servidor em vez do `python3 -m http.server`: o servidor padrão deixa o navegador reaproveitar arquivos antigos, e aí parece que a mudança "não pegou".

O `index.html` também abre com duplo clique (via `file://`), porque o catálogo é carregado como `<script>`, não por `fetch`. O servidor local é melhor para testar porque se comporta como a hospedagem real.

**Testar no celular:** no DevTools do Chrome (F12), ative o modo dispositivo (Ctrl+Shift+M) e teste em **375px** e **390px**. Ou acesse pelo celular na mesma rede usando o IP do computador.

---

## 3. Base visual (vale para todas as seções)

### 3.1 Cores e tema

Todas as cores ficam em variáveis no topo do [style.css](../assets/css/style.css): `:root` para o tema claro e `:root[data-theme="dark"]` para o escuro. **Não escreva cor solta dentro das seções.** Use a variável, para que os dois temas continuem funcionando.

| Variável | Uso |
|----------|-----|
| `--fundo` / `--fundo-2` | fundo da página / fundo alternativo |
| `--superficie` | campos, modal, select |
| `--texto` / `--texto-2` | texto principal / texto secundário (legendas, rótulos) |
| `--linha` | bordas e divisórias |
| `--destaque` / `--destaque-texto` | botão cheio (inverte entre os temas) |
| `--foto-fundo` | fundo atrás da foto do produto (claro nos dois temas, de propósito) |

**Exceção intencional:** o rodapé é **sempre escuro**, nos dois temas, e por isso usa `#0b0b0b` e branco direto. O mesmo vale para os blocos tipográficos dos cards (`.card__numero`).

**Como o tema funciona:**
1. Um script no `<head>` do `index.html` decide o tema antes de pintar a tela: usa a escolha salva em `localStorage` (`baroma-tema`) e, se não houver, a preferência do sistema.
2. O botão `#alternar-tema` troca o atributo `data-theme` no `<html>` e salva a escolha.
3. Logos: todo par `.logo-claro` / `.logo-escuro` troca sozinho pelo CSS.

### 3.2 Tipografia

O site inteiro usa **uma fonte só**, a da frase "SEU PERFUME, **DO SEU JEITO.**" da logo, definida na variável `--fonte`.

- **Fonte original da frase:** muito provavelmente a **Gotham**, que é paga e não está no Google Fonts.
- **Fonte usada no site:** a **Red Hat Display**, gratuita. Foi comparada na mesma escala com Montserrat, Figtree e Outfit e é a mais próxima em largura, no desenho do M e no peso preto. A Montserrat, que costuma ser apontada como substituta da Gotham, é cerca de 9% mais larga que a frase da logo.
- **Ritmo do slogan, usado nos títulos:** o texto vai em **peso 300** (fino) e o destaque em **peso 900** (preto). No HTML o destaque é marcado com `<strong>` dentro de `h1`, `h2` ou `h3`. Exemplo: `<h1>Seu perfume, <strong>do seu jeito.</strong></h1>`.
- **Pesos por elemento:**

| Elemento | Peso |
|----------|------|
| títulos (`h1`, `h2`, `h3`) | 300 |
| números e destaques grandes (`.card__numero b`, `.card--ver-todos b`) | 900 |
| nome do perfume no card (`.card__nome`) | 700 |
| botões e rótulos | 500 a 600 |
| texto corrido | 400 |

- Rótulos pequenos em caixa alta com espaçamento largo (`.sobretitulo`, `.card__linha`) continuam sendo a "assinatura" visual. Mantenha o padrão: 10 a 12px, `letter-spacing` entre `.14em` e `.3em`.

**Para trocar a fonte:** altere o `<link>` do Google Fonts no `index.html` **e** a variável `--fonte` no `:root` do CSS.

**Se a marca tiver licença da Gotham para web:** coloque os arquivos `.woff2` em `assets/fonts/`, declare com `@font-face` no topo do CSS e ponha `"Gotham"` em primeiro lugar no `--fonte`. Ela já está na lista como segunda opção, então funciona assim que for declarada. Depois disso, o `<link>` da Red Hat Display pode sair.

### 3.3 Botões

| Classe | Aparência | Onde usar |
|--------|-----------|-----------|
| `.botao.botao--cheio` | preenchido (preto no claro, branco no escuro) | ação principal |
| `.botao.botao--contorno` | só a borda | ação secundária |
| `.botao-icone` | redondo, só ícone | alternar tema |

### 3.4 Logos e favicon

| Arquivo | Uso |
|---------|-----|
| `logo-light-hz.png` | horizontal preta: topo no tema claro |
| `logo-dark-hz.png` | horizontal branca: topo no tema escuro e rodapé |
| `logo-vt-light.webp` / `logo-vt-dark.webp` | vertical com slogan: hero |
| `favicon.png` / `favicon-dark.png` | aba do navegador (claro/escuro) e cards sem foto |

> `logo-light-hz.png` é, na verdade, um arquivo **WebP** com extensão `.png` (veio assim). Os navegadores abrem normalmente, mas algumas ferramentas podem estranhar. Se for refazer, exporte como PNG de verdade ou renomeie para `.webp` e atualize o `index.html`.

As versões brancas foram geradas trocando a cor para branco e mantendo a transparência original. Se a logo preta mudar, gere de novo com o mesmo método:

```bash
uv run --with pillow python -c "
from PIL import Image
im = Image.open('branding/logo-light-hz.png').convert('RGBA')
w = Image.new('RGBA', im.size, (255,255,255,255)); w.putalpha(im.getchannel('A'))
w.save('branding/logo-dark-hz.png')"
```

### 3.5 Contatos espalhados pelo código

O número do WhatsApp (`5542998316868`) aparece **5 vezes**: 4 no `index.html` e 1 na constante `WHATS` do `app.js` (usada pelos cards, pelo popup e pela seleção). O link da loja aparece no `index.html` (botão do topo); nos cards, cada produto usa o próprio link que vem do `produtos.js`. Para trocar um contato, faça buscar e substituir no projeto inteiro e confira a contagem:

```bash
grep -rn "5542998316868" index.html assets/js/app.js
```

---

## 4. Seção por seção

### 4.0 Tela de abertura (loader)

**Onde:** `<div class="loader" id="loader">`, primeira coisa dentro do `<body>` · CSS `/* Tela de abertura (loader) */`, no fim do arquivo · JS: `sairDoLoader()`, no fim do `app.js`.

O favicon fica no centro, com um anel fino girando em volta, o favicon "respirando" (leve escala) e o nome "Baroma Perfumaria" embaixo. Ele segue o tema: favicon preto no claro e branco no escuro, pelo par `.logo-claro` / `.logo-escuro`.

**Quando sai:** quando as fontes e a página terminam de carregar, com uma saída em fade e uma leve ampliação. Dois limites controlam isso, no topo de `sairDoLoader()`:
- `MIN` (900 ms): tempo mínimo na tela, para não "piscar" em conexão rápida;
- `MAX` (3500 ms): tempo máximo, para nunca prender o visitante em conexão lenta.

**Seguranças:**
- Se o JavaScript falhar, a animação `loader-seguranca` do CSS esconde a tela sozinha depois de 6 s.
- A rolagem da página **não** é travada durante o loader, de propósito: se algo falhar, a página nunca fica presa.
- Para quem ativou "reduzir movimento" no sistema, o anel não gira e o favicon não pulsa: só aparece e some.

**Ajustes comuns:**
- **Tamanho do favicon:** `.loader__icone` (64px). O anel fica em `.loader__marca` (120px).
- **Velocidade do giro:** `loader-giro` em `.loader__anel` (1,6 s por volta). O tamanho do arco fica em `stroke-dasharray` (hoje cerca de 1/4 do círculo).
- **Tirar o nome de baixo:** apague o `<p class="loader__nome">`.
- **Desligar o loader:** apague a `<div class="loader">` do HTML. O `sairDoLoader()` já ignora quando ela não existe.

**Gorro de Papai Noel (temporada):**
- Um gorro em SVG (`.loader__gorro`, dentro de `.loader__cabeca`) fica sobre o favicon, "respirando" e balançando de leve junto com ele.
- Aparece **sozinho só na temporada: de 25/11 a 06/01**. Um script no `<head>` do `index.html` coloca a classe `natal` no `<html>` nesse período. Fora dele, o gorro nem aparece, então ninguém precisa lembrar de tirar.
- **Testar fora da época:** abra o site com `?natal=1` no endereço (ex.: `localhost:5500/?natal=1`). Para esconder mesmo dentro da temporada, use `?natal=0`.
- **Mudar o período:** altere a linha `var temporada = ...` no `<head>`.
- **Cores:** `.gorro__corpo` (vermelho), `.gorro__sombra` (vermelho escuro), `.gorro__barra` e `.gorro__pompom` (branco). **Posição e tamanho:** `top`, `left`, `width` e `rotate` em `.loader__gorro`.

**Decoração de Natal no catálogo (mesma temporada, mesma classe `.natal`):**
Tudo fica no bloco `/* NATAL */` no fim do `style.css`, e some sozinho fora da temporada. Acento: vermelho do gorro e dourado (`--natal-vermelho`, `--natal-dourado`), sobre o preto e branco da marca.
- **Gorro no logo do topo**, sobre o último "a" de "Baroma" (`.topo__gorro`). A posição é em % do logo, então acompanha o tamanho dele no celular e no desktop.
- **Faixa de presente** no alto da home (`.natal-faixa`), com botão para pedir ajuda no WhatsApp.
- **Cascata de luzes** pendurada no alto do hero (`<div class="natal-cascata">`): um fio dourado com fios de luz de comprimentos diferentes, lâmpadas em tom quente piscando alternadas (metade acende enquanto a outra apaga, só com `opacity`). O desenho são 3 variáveis CSS (`--cascata-fio`, `--cascata-luz-a`, `--cascata-luz-b`) geradas por `scripts/gerar-cascata.py`. Para mudar o desenho, edite o script, rode e cole a saída no lugar das 3 linhas.
- **Bolinha balançando** ao lado do título de cada seção e da página de categoria (alterna vermelho e dourado).
- **Cards como presentes:** laço (`--natal-laco`) no canto da foto. Nos inspirados (bloco preto), também uma fita cruzando. Quando o produto está na seleção, o laço sai para dar lugar ao selo "Na seleção".
- **Brilhos dourados no hero**, só na área de abertura, sem produtos por cima: neve dourada caindo (`.hero::before`) e estrelinhas de 4 pontas descendo e piscando (`.hero::after`). As camadas se movem com `transform` e piscam com `opacity`, que rodam no processador gráfico sem redesenhar a página (leve no celular). Cada camada começa um "período" acima do hero e desce exatamente esse período. Por isso **os tamanhos dos padrões precisam dividir o período** (240px no `::before`, 260px no `::after`); senão a animação dá um pulo ao recomeçar.
- **Rodapé:** linha de boas festas (`.rodape__natal`).
- **Gaveta da seleção:** opção "É para presente de Natal", que acrescenta essa frase à mensagem do WhatsApp.
- **Flocos de neve ao clicar** em "Adicionar à seleção" (só ao adicionar), "Comprar" e "Enviar seleção pelo WhatsApp". No JS: função `nevar()`, e os botões são marcados com `data-neve`. Para pôr flocos em outro botão, basta acrescentar `data-neve` nele.
- Quem pediu **"reduzir movimento"** no sistema vê a decoração parada: sem flocos, sem neve caindo e sem balanço.
- **Outras datas** (ex.: coelho na Páscoa) podem seguir o mesmo modelo: outra classe no `<html>` por período e outro SVG dentro de `.loader__cabeca`.

---

### 4.1 Topo (menu fixo)

**Onde:** `<header class="topo">` · CSS `/* Topo */`

**Comportamento atual:**
- À direita ficam o ícone do Instagram, o botão de tema e "Ir para a loja" (este último só no desktop).
- Fica fixo no alto (`position: sticky`), com fundo translúcido e desfoque.
- Os links do menu levam à página de cada categoria (`href="#/inspirados"`). A logo volta para a home (`href="#/"`).
- Abaixo de **1000px** o menu e o botão "Ir para a loja" somem (`.so-desktop`). No celular ficam só a logo e o botão de tema.

**Ajustes comuns:**
- **Adicionar uma linha ao menu:** copie um `<a>` e use `href="#/<id>"`, com o `id` da lista `GRUPOS` no `app.js`.
- **Link para uma âncora comum** (ex.: `href="#contato"`): funciona nas duas telas e não troca de tela.
- **Tamanho da logo:** `.topo__logo img` (132px no celular, 150px no desktop).
- **Altura do topo:** `.topo__linha { height: 72px }`. Se mudar, ajuste também `scroll-padding-top` no `html` (hoje 84px), senão o título da seção fica escondido atrás do menu quando a página rola.

**Pendência conhecida:** não existe menu hambúrguer no celular. As seções da home e os botões de linha na página da categoria resolvem a navegação, mas se o menu crescer vale criar um.

---

### 4.2 Hero (abertura da home)

**Onde:** `<section class="hero">` · CSS `/* Hero */`

**Estrutura:** à esquerda, sobretítulo, título, texto e dois botões ("Ver as linhas", que desce até as categorias, e WhatsApp). À direita, a logo vertical, que só aparece a partir de 900px.

**Ajustes comuns:**
- **Título:** `<h1>`. A parte dentro de `<strong>` vai para a linha de baixo, em peso preto (ritmo do slogan).
- **Texto de apoio:** `.hero__lead`, com largura máxima de 520px para a leitura ficar confortável.
- **Mensagem pronta do WhatsApp:** está no `href` como `?text=` codificado para URL. Para gerar o texto codificado, rode no console do navegador `encodeURIComponent('sua mensagem')`.

**Atenção ao "80+":** a loja online lista hoje 67 itens na linha de inspirados (59 perfumes e mais 8 da Biblioteca Olfativa). Se o número real de opções for outro, ajuste aqui e no rodapé, para não prometer o que o cliente não encontra. As seções de categoria mostram a contagem real automaticamente.

**Ideias para evoluir:** trocar a logo da direita por uma foto de produto ou da loja física, ou colocar um vídeo curto em loop.

---

### 4.3 Seções de categoria com carrossel (home)

**Onde:** `<div id="categorias">` no HTML (vazio, preenchido pelo JS) · CSS `/* Home: seções de categoria com carrossel */` · JS: `desenharHome()`, `iniciarCarrosseis()` e `mover()`.

São montadas a partir da lista **`GRUPOS`** no topo do `app.js`, uma seção por item e na mesma ordem. Cada seção tem:
- **Sobretítulo automático:** número da seção, quantidade de opções disponíveis e o menor preço ("01 · 67 opções · a partir de R$ 59,00"). Tudo calculado a partir dos dados, então nunca fica desatualizado.
- **Título** (`titulo` no `GRUPOS`, aceita `<strong>`) e **descrição** (`desc`).
- **Setas** (só no desktop) e o botão **"Ver todos"**, que abre a página da categoria.
- **Carrossel** com até `ITENS_CARROSSEL` produtos (hoje 12): primeiro os que têm foto, na ordem da loja. No fim vem um card "Ver todos" com a contagem.
- Categoria sem nenhum produto disponível **não aparece**. A regra vale para o site inteiro, via `grupo()` no `app.js`: o grupo também some do link no menu do topo, dos botões da página de categoria e do endereço direto (`#/importados` vazio volta para a home). Quando a loja recadastrar os produtos e o script rodar, o grupo volta sozinho, sem mexer no código. Em dez/2026 a loja esvaziou Importados, Árabes, Victoria's Secret e Aura Beauty, por isso hoje só aparecem Inspirados e Casa.

**Cards do carrossel** são a versão compacta (`cardHTML(p, true)`): foto, rótulo, nome e preço, **sem botões**, para a home não ficar carregada. Clicar abre o modal, que tem "Comprar" e WhatsApp.

**Como o carrossel funciona:**
- É rolagem nativa com `scroll-snap`: no celular a pessoa arrasta com o dedo e o card "encaixa".
- **Passa sozinho** a cada `TEMPO_CARROSSEL` ms (hoje 3500) e, no fim, volta ao começo. Cada carrossel começa defasado do anterior para não andarem todos juntos.
- **Pausa** quando a pessoa passa o mouse, toca ou navega pelo teclado, quando a seção sai da tela, quando a aba fica em segundo plano e quando a pessoa está na página de categoria.
- **Não anda sozinho** para quem ativou "reduzir movimento" no sistema (acessibilidade). As setas e o arrastar continuam funcionando.
- O carrossel fica **dentro da largura do conteúdo** (a mesma do título e do botão "Ver todos"), sem passar das bordas, mesmo em telas muito largas.

**Ajustes comuns:**
- **Trocar a ordem das categorias:** reordene a lista `GRUPOS`. Isso também muda a ordem dos botões na página da categoria.
- **Textos de cada categoria:** `titulo` e `desc` no `GRUPOS`.
- **Velocidade:** `TEMPO_CARROSSEL`. Para desligar o avanço automático, aumente para um valor alto ou remova o `setInterval` em `iniciarCarrosseis()`.
- **Quantos produtos por carrossel:** `ITENS_CARROSSEL`.
- **Quantos cards aparecem por vez:** variável `--por-vez` em `.carrossel__trilho`, hoje **2 no celular, 3 a partir de 600px e 4 a partir de 1000px**. O espaço entre os cards fica em `--gap`. A largura de cada card é calculada a partir dessas duas variáveis, então basta trocar o número.
- **Escolher os destaques à mão:** hoje a seleção é automática. Para fixar produtos, crie uma lista de `id`s por grupo e use-a em `desenharHome()` no lugar do `sort`.

---

### 4.4 Página da categoria

**Onde:** `<div data-tela="categoria">` › `<section class="catalogo">` · CSS `/* Página da categoria */` e `/* Catálogo */` · JS: `abrirCategoria()` e as funções de filtro.

Abre quando o endereço é `#/<id>`. O título, a descrição e o sobretítulo ("a partir de R$ X") vêm do `GRUPOS`, e o título da aba do navegador muda junto.

#### Peças

| Peça | HTML | JS |
|------|------|----|
| Voltar | `.voltar` (`href="#/"`) | rota |
| Título e descrição | `#titulo-catalogo`, `#desc-catalogo` | `abrirCategoria()` |
| Busca (dentro da linha) | `#busca` | evento `input` (espera de 120ms) |
| Trocar de linha | `#filtro-grupo` (links `#/<id>`) | `desenharGrupos()` |
| Filtro de tipo (Feminino, Masculino…) | `#filtro-sub` | `desenharSubs()`: só aparece quando a linha tem 2 tipos ou mais |
| Contagem | `#contagem` | `desenharGrade()` |
| Mostrar esgotados | `#mostrar-indisponiveis` | `estado.esgotados` |
| Ordenação | `#ordem` | `ordenar()` |
| Grade de cards | `#grade` | `desenharGrade()` |
| Lista vazia | `#vazio` | aparece quando a lista fica sem nenhum produto |

Todo filtro passa pelo objeto `estado` e chama `atualizarCategoria()`. Para criar um filtro novo, siga o mesmo caminho: guarde o valor no `estado`, aplique dentro de `visiveis()` e chame `atualizarCategoria()`. Ao trocar de categoria, a busca e o filtro de tipo são zerados. A ordenação e o "mostrar esgotados" são mantidos.

#### O card (versão completa)

Montado por `cardHTML(p, false)`, a mesma função do carrossel, mas com os botões. Partes:

- **Foto** (`.card__foto`), via `fotoHTML(p, true)`:
  - Para **inspirados com número**, o card mostra o bloco tipográfico "Nº 317" (`.card__numero`) em vez da foto, porque na loja todos usam a mesma imagem.
  - Para **produtos sem foto na loja**, mostra um bloco tipográfico com marca e nome (`.card__numero--nome`). Hoje isso acontece com toda a Victoria's Secret e a Aura Beauty e com 7 importados. Quando a foto for cadastrada na loja e o script rodar, a foto aparece sozinha.
  - Para voltar a mostrar a foto em vez desses blocos, remova os dois `if (noCard ...)` de `fotoHTML()`.
  - **Fotos responsivas (`srcset`):** a loja serve cada foto em 300x300 (~10 KB) e em 600x600 (~34 KB). O script grava a de 600, e `fontesFoto()` monta o `srcset` com as duas. O navegador baixa a menor que fica nítida na tela: no celular, quase sempre a de 300, cerca de 3x mais leve. O `sizes` vem de `TAM_CARD` (cards, ligado às colunas da `.grade` e do carrossel) e de `TAM_POPUP` (foto do popup). **Se mudar o número de colunas no CSS, ajuste `TAM_CARD`.** A miniatura da gaveta usa sempre a de 300.
  - A foto usa `mix-blend-mode: multiply` sobre `--foto-fundo`, para que fotos com fundo branco se misturem ao quadro.
- **Selos** (`.selo`): "Esgotado" e "Oferta" (este último quando a loja tem preço riscado).
- **Rótulo** (`.card__linha`): "Inspiração nº X", a marca ou a linha, definido pela função `rotulo()`.
- **Nome** (`.card__nome`): também abre o modal.
- **Preço** (`.card__preco`): mostra "A partir de" quando o produto tem variações. Esgotado mostra "Consulte disponibilidade".
- **Ações:** "Comprar" leva à página do produto na loja. O ícone abre o WhatsApp com mensagem pronta, montada pela função `linkWhats()`, que tem uma versão para disponível e outra para esgotado.

**Ajustes comuns:**
- **Colunas da grade:** `.grade` tem 2 colunas no celular, 3 a partir de 700px e 4 a partir de 1080px.
- **Ordem "Em destaque":** é a ordem em que os produtos vêm da loja, com os disponíveis primeiro. Para mudar, edite a função `relevancia` em `ordenar()`.
- **Esgotados visíveis por padrão:** marque `checked` no `#mostrar-indisponiveis` **e** mude `esgotados: true` no `estado`.

**Ideias para evoluir:**
- Filtro por faixa de preço ou por marca (o dado `linha` já traz a marca dos originais e árabes).
- Guardar também o filtro de tipo no endereço (`#/inspirados/feminino`) para mandar links ainda mais específicos.

---

### 4.5 Modal de detalhe

**Onde:** `<dialog class="modal">` · CSS `/* Modal de detalhes */` · JS: função `abrir(id)`.

Abre ao clicar na foto ou no nome de qualquer card, no carrossel ou na grade. Para produtos com **tamanhos de frasco** (hoje, todos os inspirados: 15, 30, 60 e 120 ml), o popup mostra **um botão por tamanho com o preço de cada um**. Os tamanhos esgotados aparecem riscados e desabilitados. Já vem escolhido o menor tamanho disponível. Ao trocar de tamanho, o preço exato, o botão da seleção, o "Comprar no site" (que abre a loja já naquele tamanho, via `?sku=`) e a mensagem do WhatsApp acompanham. As funções são `abrir()`, `atualizarModal()` e `oferta()` (preço, estoque e link de um produto num tamanho). Usa o `<dialog>` nativo do navegador, que já fecha com Esc e prende o foco. Fecha também no X e no clique fora. Mostra a **foto real** (inclusive dos inspirados), o rótulo, o nome, o preço, um texto curto e os dois botões. Na home, é por ele que a pessoa compra.

**Texto curto (`nota`):** são 3 textos genéricos, para inspirados, linha casa e originais. **Não temos descrição olfativa de cada produto** (notas de topo, coração e fundo). Ela está na página do produto na loja, mas a listagem que o script lê não traz esse dado.

**Para trazer a descrição real:** estender o `atualizar-catalogo.py` para abrir a página de cada produto e extrair a descrição. São 164 requisições a mais e leva cerca de 1 a 2 minutos. Depois, mostrar `p.descricao` no lugar de `nota`. Não invente notas olfativas à mão: se o texto divergir da loja, gera reclamação.

---

### 4.5.1 Minha seleção (envio de vários perfumes pelo WhatsApp)

**Para que serve:** o cliente junta os perfumes que chamaram a atenção e manda a lista inteira numa mensagem só para o WhatsApp da loja, e o **vendedor fecha a venda**. É o caminho principal de conversão. O botão "Comprar no site" continua existindo para quem prefere finalizar sozinho na Loja Integrada. **Não há integração com o carrinho da loja, por decisão do negócio.**

**Onde:** HTML no fim do `index.html` (`#abrir-selecao`, `#aviso`, `<dialog class="gaveta">`) · CSS `/* Minha seleção */`, no fim do arquivo · JS: bloco `MINHA SELEÇÃO` no `app.js`.

**Fluxo:**
1. No popup do perfume, o botão **"Adicionar à seleção"** coloca o item na lista, fecha o popup e mostra o aviso "X entrou na sua seleção", com um atalho "Ver seleção". A pessoa continua navegando.
2. Se o item já está na seleção, o botão vira **"Na seleção · remover"**.
3. Os cards dos itens escolhidos ganham a marca **"Na seleção"** e um contorno.
3a. **Cada item vai com o tamanho escolhido** no popup, e o mesmo perfume pode entrar em mais de um tamanho. Na gaveta, cada item com tamanhos tem um seletor para trocar o frasco sem voltar ao popup. Assim o total e a mensagem saem com **valores exatos**, sem "a partir de".
4. O botão flutuante **"Minha seleção (N)"** aparece quando há pelo menos 1 item. No desktop fica centralizado embaixo; no celular, à esquerda do botão do WhatsApp.
5. A **gaveta** lista os itens (com remover), o total estimado e o botão **"Enviar seleção pelo WhatsApp"**.

**Mensagem enviada** (função `mensagemSelecao()`):
```
Olá! Montei minha seleção no catálogo da Baroma:

1. Nº 317 La Bomba Carolina Herrera (inspiração) · 60 ml — R$ 119,00
2. Khamrah (Lattafa) — R$ 319,00
3. Figo (Biblioteca Olfativa) — esgotado, me avise quando chegar

Total: R$ 438,00
(1 item esgotado ou a consultar)

Pode me ajudar a finalizar?
```
- O **total** soma só os itens disponíveis com preço. Se algum item tem variação de tamanho, o total vira "a partir de". Itens esgotados ou sem preço aparecem na lista, mas ficam fora da soma, e a gaveta avisa "+ N itens ... o vendedor confirma com você".

**Onde fica salva:** no navegador do cliente (`localStorage`, chave `baroma-selecao`). Cada item é `{ id, v }`, com o produto e o tamanho. Seleções salvas no formato antigo (só o id) são convertidas sozinhas para o menor tamanho disponível. Se o tamanho salvo deixar de existir na loja, o item também volta para o menor disponível. A seleção sobrevive a recarregar a página e a fechar e abrir o site no mesmo aparelho. Não vai para nenhum servidor e não é compartilhada entre aparelhos. Ao abrir o site, itens que **saíram do catálogo** são descartados automaticamente da seleção.

**Ajustes comuns:**
- **Texto da mensagem:** `mensagemSelecao()` (abertura, formato de cada linha e fechamento).
- **Textos da gaveta:** direto no HTML (`.gaveta__dica`, título, botão).
- **Não fechar o popup ao adicionar:** no `app.js`, no clique de `[data-selecionar]`, troque o `el.modal.close()` por `s.outerHTML = botaoSelecaoHTML(p)`.
- **Número do WhatsApp:** usa a mesma constante `WHATS` do resto do site.

---

### 4.6 Rodapé

**Onde:** `<footer class="rodape" id="contato">` · CSS `/* Rodapé */`

São quatro colunas no desktop (2 no tablet e 1 no celular):
1. logo branca e texto institucional;
2. **Onde estamos**: endereço com link para o Google Maps;
3. **Fale conosco**: WhatsApp e e-mail;
4. **Horário de atendimento**.

A linha de base traz o ano (automático) e a data em que o catálogo foi atualizado (vem do `produtos.js`).

**Ajustes comuns:**
- **Endereço:** troque o texto **e** o `query=` do link do Maps.
- **Horário:** texto direto no HTML.
- **Redes sociais:** o Instagram (`@baromaperfumaria`) está na coluna "Fale conosco" e também como ícone no topo (`.topo__acoes`). Para outra rede (TikTok, Facebook), acrescente um link na mesma coluna. Se virar uma coluna própria, serão 5 colunas: ajuste `grid-template-columns` no `@media (min-width: 1000px)`.

---

### 4.7 WhatsApp flutuante

**Onde:** `<a class="whats-flutuante">` · CSS `/* WhatsApp flutuante */`

Botão redondo fixo no canto inferior direito, no **verde oficial do WhatsApp** (`#25D366`, ícone branco), igual nos dois temas. É a única peça fora do preto e branco da marca, de propósito: o cliente reconhece de longe e é onde a venda fecha. Para voltar às cores do tema, troque `background` por `var(--destaque)` e `color` por `var(--destaque-texto)`.

---

## 5. Catálogo de produtos (dados)

**Fonte:** as páginas de categoria públicas da Loja Integrada. Não usa API nem chave.

**Atualizar:**
```bash
python3 scripts/atualizar-catalogo.py
```
O script imprime quantos itens leu por categoria e o total final. Rode sempre que mudar preço, produto ou estoque na loja. **Produto removido ou desativado na loja só sai do site depois que o script roda.**

**Versão no `index.html`:** ao final, o script troca o `?v=` do `<script src="assets/js/produtos.js?v=...">` no `index.html` por um código calculado do conteúdo do catálogo. Assim, cada atualização muda o endereço do arquivo e o navegador do visitante baixa a versão nova em vez de usar a antiga em cache. Por isso **não remova o `?v=`** dessa linha. Se ela for alterada, o script avisa que não conseguiu fazer a troca.

**O que o script faz com cada produto:**

| Campo | Origem |
|-------|--------|
| `id`, `url`, `img` | listagem da loja (a foto é pedida em 600×600) |
| `preco`, `de`, `aPartir` | preço promocional, preço riscado e "a partir de" |
| `disponivel` | ausência da marca `indisponivel` |
| `grupo`, `sub` | categoria em que o produto foi encontrado (lista `CATEGORIAS`) |
| `nome`, `linha`, `codigo` | tratados a partir do nome da loja (ver abaixo) |

**Tamanhos de frasco** (função `extrair_variacoes()`): para cada produto disponível com "a partir de" na listagem, o script abre a **página do produto** e lê cada tamanho, com nome, preço, estoque e código (SKU). Hoje são 59 páginas, cerca de 1 minuto a mais. Cada produto ganha o campo `variacoes`:

```json
"variacoes": [
  {"id": "400850523", "nome": "15 ml", "sku": "INSP-LA-BOM-FEM-15", "preco": 59.0, "de": null, "disponivel": false},
  {"id": "400850525", "nome": "60 ml", "sku": "INSP-LA-BOM-FEM-60", "preco": 119.0, "de": null, "disponivel": true}
]
```

- O `preco` do produto (o "a partir de" dos cards) passa a ser o **menor preço entre os tamanhos disponíveis**. Antes era o menor de todos, mesmo esgotado: o La Bomba aparecia "a partir de R$ 59" com o 15 ml esgotado.
- Se a página de um produto falhar, o script avisa e segue. Aquele produto fica só com o "a partir de", sem os tamanhos.
- A leitura depende do HTML da página do produto na Loja Integrada (`var variacoes = ...`, `.atributo-item` e `.acoes-produto`). Se a loja mudar o tema, é aqui que se ajusta.

**Tratamento de nomes** (função `montar()`):
- `317 INSPIRAÇÃO LA BOMBA CAROLINA HERRERA` vira o código `317` e o nome "La Bomba Carolina Herrera".
- `KHAMRAH - LATTAFA` vira o nome "Khamrah" com a linha "Lattafa".
- A capitalização é corrigida pela função `titulo()`. Siglas como VIP e YSL ficam na lista `SIGLAS`, e preposições como "de" e "la" na lista `MINUSCULAS`. **Se algum nome sair com a capitalização estranha, acrescente a palavra numa dessas listas** em vez de corrigir no `produtos.js`, que é sobrescrito a cada atualização.
- Produtos que começam com "TESTE" são ignorados.

**Se a loja criar ou renomear uma categoria:** acrescente na lista `CATEGORIAS` do script. As **subcategorias vêm primeiro** e as categorias-mãe depois, para que cada produto receba o tipo mais específico. Os slugs aparecem na URL da categoria na loja.

**Se o script parar de achar produtos** (total 0 ou muito baixo): provavelmente a Loja Integrada mudou o HTML do tema. Abra uma categoria no navegador, inspecione um produto e ajuste as expressões regulares em `extrair()`.

---

## 6. Checklist antes de publicar qualquer ajuste

- [ ] Testado nos **dois temas** (botão da lua/sol).
- [ ] Testado em **375px** (celular), **768px** (tablet) e **1440px** (desktop), **sem rolagem horizontal**.
- [ ] Links de "Comprar" abrem o produto certo na loja.
- [ ] Botões de WhatsApp abrem com a mensagem certa.
- [ ] Console do navegador (F12) sem erros vermelhos.
- [ ] Nenhuma cor solta nova no CSS: tudo via variável.
- [ ] Texto revisado: acentuação, preços, horários, promessas comerciais.
- [ ] Se mexeu nos dados: rodou o `atualizar-catalogo.py` e conferiu o total.

---

## 7. Publicação

Como é um site estático, qualquer hospedagem de arquivos serve. Opções gratuitas: Netlify (arraste a pasta), Cloudflare Pages, GitHub Pages ou Vercel. Suba a pasta inteira **sem** `scripts/` e `docs/` (não fazem mal, mas não são necessárias).

**Para manter o catálogo atualizado sozinho:** agendar o script (ex.: GitHub Actions uma vez por dia) para regenerar o `produtos.js` e publicar. Hoje a atualização é manual.

**Domínio:** se o catálogo for ficar num subdomínio (ex.: `catalogo.baromaperfumaria.com.br`), basta criar o registro DNS apontando para a hospedagem escolhida.

---

## 8. Pendências e backlog

| Prioridade | Item | Seção |
|------------|------|-------|
| Alta | Confirmar o "80+ inspirados" (a loja online lista 67 hoje) | Hero, rodapé |
| Alta | Apagar os produtos "TESTE DE VARIAÇÃO" da Loja Integrada (aparecem para o cliente lá) | loja |
| Média | Imagem de compartilhamento (`og:image`) e tags Open Graph, para o link ficar bonito no WhatsApp e no Instagram | `<head>` |
| Média | Descrição olfativa real no modal (ver 4.5) | Modal |
| Média | 35 produtos sem foto na loja (27 deles disponíveis, incluindo **toda** a Victoria's Secret e a Aura Beauty): subir as fotos lá, e o site troca o bloco tipográfico pela foto ao rodar o script | dados |
| Média | Atualização automática diária do catálogo (ver 7) | dados |
| Baixa | Filtro de tipo no endereço (`#/inspirados/feminino`) | Categoria |
| Baixa | Medição de cliques em "Comprar" e WhatsApp (Google Analytics ou Meta Pixel) | geral |
| Baixa | Menu hambúrguer no celular, se o menu crescer | Topo |
