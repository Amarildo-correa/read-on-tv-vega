# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Read on TV: leitor das notícias da Agência Brasil (RSS) para Fire TV com Vega OS, em React Native 0.83 + TypeScript. É a reescrita de um app Lightning/Blits, guardado em `base/`.

## Comandos

VVD, Metro, teclas, captura de tela e logs: skill `vega-os-dev`.

```bash
npm run build:nativo                              # 1º o módulo C++ (dist/ fica fora do Git); repita se mudar foco-nativo/
npm ci
npm test                                          # Jest
npx jest test/dominio.spec.ts -t "lê os campos"   # um teste só
npm run lint                                      # ou lint:fix
npx tsc --noEmit                                  # não há script npm para a checagem de tipos
npm run build:debug                               # com Fast Refresh, via `npm start` (Metro)
npm run build:release                             # pacotes em build/<arquitetura>-release/
```

- O lint passa com avisos conhecidos (`sdl-package-version-check-imports`, `missing-accessibility-hint`, `no-inline-styles`); o que não pode é erro.
- Pacote `com.readontv.vega`; o componente, `com.readontv.vega.main`, tem de ser igual em `app.json` e `manifest.toml`.
- `index.js` chama `LogBox.ignoreAllLogs()`: erros e avisos não aparecem na tela, só no log.

## `foco-nativo/`: Turbo Module C++

Sons das teclas e visual de foco sem passar pelo React, na arquitetura do `~/apps/idl-turbo-module`. É um pacote à parte (`file:./foco-nativo`), compilado nas 3 arquiteturas antes do app; o app importa o `dist/`.

- **Threads:** o JS registra cada focável uma vez; `IView` só na thread de UI (`postToUi`); o áudio tem thread própria, com um stream PCM, e os sons são gerados em memória (`Sons.cpp`).
- **Constantes IDL** (`AudioUsage::MEDIA` etc.) viram símbolo indefinido: o build passa e o app aborta ao abrir. Construa pela string e confira com `llvm-nm -DC --undefined-only` (nenhum `apmf::iface`).
- **Manifest:** `com.amazon.audio.stream` e `.control`. Não adicione `com.amazon.audio.system`: com ele o Vega toca os sons nativos por cima.

## `base/`: referência, somente leitura

`base/` é o app Lightning/Blits original. Consulte-o para saber o comportamento e as medidas esperadas, mas não o edite nem o importe. Ele está fora do Git, do bundle (`metro.config.js`) e do TypeScript (`tsconfig.json`).

## Arquitetura

**Dados:** `services/agenciaBrasil.ts` pede os 12 feeds em paralelo → `services/rss.ts` lê o XML por regex (o Hermes não tem `DOMParser`) → `domain/materias.ts` junta, remove duplicados, separa por aba e monta as linhas.
- A carga é uma promessa única por sessão, usada pelas duas telas; só uma falha total a descarta. A Matéria busca pelo `id` nessa mesma lista, sem outro pedido à rede.
- A ordem de `FEEDS` em `domain/catalogo.ts` é prioridade: matéria repetida fica com a editoria do primeiro feed.
- `domain/` são funções puras, sem React. `catalogo.ts` concentra feeds, abas, destinos da coluna e ações do menu: item novo entra ali, não nos componentes.

**Telas:** a pilha em `App.tsx` tem só `Inicio` e `Materia`. Os outros destinos da coluna (Busca, Biblioteca etc.) não são rotas: são um `TelaDestino` dentro do Início. O Início continua montado quando a Matéria abre, e é isso que preserva as listas e a posição; o foco, quem devolve é o Início. A pilha não tem transição: toda troca de view (rota ou destino) é a cortina de `components/TrocaDeView`, e view nova precisa dela.

**Foco e teclas:** é a parte mais delicada; a lógica está em `screens/Inicio.tsx`, `app/foco.ts`, `app/menuContexto.ts`, `app/coluna.ts` e `app/teclas.ts`.
- O foco direcional é do Vega (foco cartesiano, `Carousel`, `TVFocusGuideView`). Por código, só pelo `ControleFoco` (`foco.pedir(id)`), nunca com `FocusManager.focus` direto: o Vega ignora sem avisar um pedido feito cedo demais, e o controle repete até o `onFocus` confirmar.
- O foco chega ao JS pelo evento do módulo nativo, que toma o lugar do `onFocus`/`onBlur` do React: **não os use** num focável; passe os avisos a `useFocavel` ou `useBotao`.
- O visual de foco são duas camadas sobrepostas (`components/Camadas.tsx`; no `Cartao`, à mão) que o nativo alterna: nada é redesenhado ao mover o foco, então não guarde "focado" em estado. Nenhuma das duas leva `opacity` no estilo (anularia a do nativo), e as duas levam `collapsable={false}`. O nativo só conclui o registro quando as três views existem (`montar`, em `FocoNativo.cpp`), porque o Vega não avisa da montagem. Para prender o desenho (menu aberto, ação inicial do menu), use `desenho` de `useFocavel`.
- O Vega não restaura o foco ao voltar de uma tela nem quando o focado desmonta. Quem devolve é o Início (`recuperarFoco`); a cada tecla, `foco.conferir` recupera o foco se ele não estiver em lugar nenhum.
- Todo focável usa `useFocavel(id)` (ou `useBotao`), que o registra no controle e no nativo. Guarde ids, não nós: o `Carousel` recicla as views.
- Nunca tire o foco de um cartão com o OK apertado: o `Carousel` não vê a soltura e para de responder ao direcional. Por isso o menu de contexto só recebe o foco na soltura da tecla (`aoSoltarOk`, de `teclas.ts`), não no `onPressOut`, que não garante a tecla solta; até lá o foco é só desenhado (`ContextoMenu`, `destacado`) e o menu não aceita ação.
- Focar já seleciona, sem OK: uma aba troca as linhas, e um item da coluna troca o destino. A seleção aparece na hora (`vista`), mas o conteúdo só monta depois de `duracao.assentar` (`aplicada`, em `app/escolha.ts`). O OK leva o foco ao conteúdo: na coluna, ao último cartão (Início) ou ao botão da tela; numa aba, ao 1º cartão dela.
- A ref `zona` diz onde está o foco e decide o que ☰ e Voltar fazem; se o menu está aberto, quem diz é só `useMenuContexto`. Uma área focável nova precisa atualizá-la no `onFocus`.
- O OK segurado é o `onLongPress` do `Pressable`, que já cancela o `onPress` da soltura. `teclas.ts` cuida só do ☰, do ←, da soltura do OK e da conferência do foco. Com o menu de contexto aberto, ← e Voltar o fecham, e ☰ o fecha e vai para a coluna.
- O encolher do OK é `useEscalaPress`, não o do `Carousel`, que não se desfaz com o OK apertado.
- O Vega pode entregar o mesmo evento de tecla duas vezes; `teclas.ts` trata isso. Teste ☰ no build Release: no Debug ela abre o menu de desenvolvimento.
- Sons de navegação: todos são próprios. Direcional (na chegada do foco), OK e ☰ (na soltura) e Voltar tocam no nativo, sem JS; a borda (o direcional solto sem o foco chegar a lugar nenhum, `ControleFoco.chegadas`) é o JS que pede, em `teclas.ts`, e direção com outra ação entra em `temAcao`. O foco levado por código é mudo (`duracao.semSomFoco`, em `app/foco.ts`). Eles **não** seguem o ajuste "sons do sistema": sem `com.amazon.audio.system`, `areSystemSoundsEnabledAsync` responde sempre `false` (medido no VVD), e obedecê-lo deixaria o app mudo.

**Listas:** tudo é `Carousel` (`@amazon-devices/vega-carousel`): as linhas são um vertical de `Trilho`s, cada um com o seu horizontal, e as abas são outro horizontal (`components/Abas.tsx`).
- O `Carousel` só redesenha um item quando a chave dele muda. Estado que muda com o item montado vai por contexto (`ContextoAbas`), não pelo `renderItem`.
- Quantos itens ficam montados está em `trilho`, `linhas` e `abas`, em `theme/tokens.ts`.
- As fotos são `FastImage`. Ao focar um cartão, `app/antecipacao.ts` baixa as que vêm logo depois do que está montado; a janela sai de `trilho`, `linhas` e `antecipacao`.
- Trocar de aba ou de destino desmonta as linhas. `domain/memoria.ts` guarda linha e cartão por aba, e a lista remonta na posição (`initialStartIndex`). Passe `initialStartIndex` só com valor fixo desde a montagem (`components/Linhas.tsx`): se mudar depois, os cartões se deslocam. O Topo não rola a lista: remonta na 1ª linha, com a mesma piscada da troca de aba (`pisca`).

## Convenções

- Código, comentários e textos em português.
- Cores, fontes, medidas e tempos vêm de `theme/tokens.ts`, nunca soltos no componente. As medidas são px de uma tela 1920×1080, convertidas por `u()`.
- `cor.foco` (amarelo) é exclusiva do foco do controle.
- Em `duracao`, `passoCartao`, `passoLinha` e `passoAba` estão em segundos (unidade do `Carousel`); o resto, em ms.
- O nome do arquivo em `assets/fonts/` é o nome da família da fonte.
- Os ícones são traçados SVG escritos em `components/Icone.tsx`. Ícone novo entra também em `NomeIcone` (`domain/tipos.ts`).
- O alias `~/` só existe no Jest; use imports relativos.
- Módulo nativo `@amazon-devices/*` usado em teste precisa de mock em `test/__mocks__/` e de entrada em `moduleNameMapper` (`jest.config.json`).
