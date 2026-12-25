# O que roda com e sem JS

Levantamento feito em 2026-12-14 num Fire TV Stick real (armv7l, Vega OS 2.1), commit `680dd66`. Serve de ponto de partida para achar novas formas de tirar trabalho do JS. Leia antes o `CLAUDE.md`, que traz a arquitetura e as regras do projeto.

## Como foi medido

O JS foi travado de propósito com um laço ocupado (`while (Date.now() < fim) {}`), de três formas:

1. **5 s no OK do botão "Pesquisar"** (tela Busca), em `components/TelaDestino.tsx`.
2. **Para sempre, 10 s depois da abertura**, em `index.js`.
3. **20 s a cada 25 s**, em `index.js`.

Durante cada trava, foram mandadas teclas pelo `inputd-cli` e pelo controle do usuário, com captura de tela (`gwsi-tool-screenshooter`) e log (`loggingctl log -f`), e o usuário conferiu os sons de ouvido. Todas as travas eram temporárias e saíram do código.

**Limite do sistema:** com o JS parado e teclas chegando, o Vega encerra o app em cerca de 8 s (`acr_core_dump ... AppNotResponding`). Travas de 5 s passaram; as de 20 s e a permanente terminaram com o app fechado. Portanto nenhuma estratégia pode depender de o JS ficar parado por muito tempo: ele precisa continuar respondendo.

## O que funcionou com o JS travado

| Comportamento | Quem faz | Onde |
|---|---|---|
| Mover o foco com o direcional (cartões, abas, coluna) | Vega: foco cartesiano, `Carousel`, `TVFocusGuideView` | sistema |
| Visual de foco (camada amarela e camada de repouso) | módulo nativo: listener de mudança de foco troca a opacidade das duas camadas | `foco-nativo/kepler/turbo-modules/Focaveis.cpp` |
| Som do direcional | módulo nativo, no mesmo listener de foco | `Focaveis.cpp` → `Sons.cpp` |
| Som do OK e do ☰ (na soltura) | módulo nativo, listener de tecla do focável | `Focaveis.cpp` |
| Som do Voltar | módulo nativo, listener de "back" da janela (responde `false`, não consome) | `Focaveis.cpp` |
| Tocar os sons | `ISoundPlayer` (WAV gravados em `/tmp` na abertura), thread própria | `Sons.cpp` |
| Home | sistema | — |

O módulo nativo não age por conta própria: ele se inscreve nos avisos do Vega (`IFocusManager::addFocusChangeListener`, `addKeyEventListener`, `addBackEventListener`) e responde na hora, sem passar pelo JS.

## O que parou com o JS travado

| Comportamento | Por que depende do JS | Onde |
|---|---|---|
| Abrir e fechar a coluna (☰ e foco entrando nela) | `useColuna`: estado React (`setAberta`) e animação iniciada pelo JS | `app/coluna.ts`, `app/deslize.ts`, `screens/Inicio.tsx` (`aoFocarColuna`, `alternarColuna`) |
| Trocar o destino da coluna (Busca, Biblioteca…) e a aba | estado React (`useEscolhaAdiada`) e remontagem do conteúdo depois de `duracao.assentar` | `app/escolha.ts`, `Inicio.tsx` |
| Voltar da coluna aos cartões depois de trocar de destino | o JS remonta as linhas, aponta o → para o cartão lembrado (`apontarPalco`) e devolve o foco (`foco.pedir`, `recuperarFoco`) | `Inicio.tsx`, `app/foco.ts` |
| Abrir a matéria (OK no cartão) | `onPress` do `Pressable` + navegação React | `components/Cartao.tsx`, `App.tsx` |
| Menu de contexto (OK segurado) | `onLongPress`, estado React, foco pedido na soltura (`aoSoltarOk`) | `app/menuContexto.ts`, `components/MenuContexto.tsx`, `app/teclas.ts` |
| Voltar como ação (fechar menu, sair da coluna) | `BackHandler` | `Inicio.tsx`, `screens/Materia.tsx` |
| Recados ("Ação em desenvolvimento") | estado React + `Animated` | `components/Recado.tsx` |
| Cartões ainda não montados | o `Carousel` pede ao React para desenhar e reciclar itens; cada item novo só ganha visual e som de foco depois de `useFocavel` → `FocoNativo.ligar` | `components/Trilho.tsx`, `components/Linhas.tsx`, `app/foco.ts` |
| Pré-carga de fotos ao focar | `antecipar(fotosAdiante(...))` no `onFocus` do cartão | `app/antecipacao.ts`, `Inicio.tsx` |
| Apagar as fotos do armazenamento em segundo plano | o JS ouve o estado do app e chama `limparCacheDeFotos()`; quem apaga é o cache do Vega | `app/cacheFotos.ts`, `FocoNativo.cpp` |
| Memória de posição por aba | `memoria.guardar` no `onFocus` do cartão | `domain/memoria.ts` |
| Conferir se o foco se perdeu | `foco.conferir` a cada tecla, por `useTVEventHandler` | `app/teclas.ts`, `app/foco.ts` |

Quando a trava acaba, o JS processa de uma vez os eventos acumulados: as trocas de aba ou destino e os recados aparecem em seguida.

## Não testado sem JS

- **Animações com `useNativeDriver: true`** (deslize da coluna e do menu, encolher do OK em `useEscalaPress`): rodam na thread de UI, mas quem as inicia é o JS (`Animated.timing(...).start()`). Uma animação já iniciada provavelmente termina sozinha; uma que precisa começar durante a trava, não.
- **O encolher do OK** começa no `onPressIn`, que é JS. É provável que não aconteça com o JS travado.
- **Rolagem do `Carousel`** ao andar além dos itens visíveis: o foco andou entre cartões já montados; não foi testado andar para muito além deles.

## Quanto JS roda a cada tecla hoje

Com o JS livre, cada mudança de foco ainda passa por ele:

1. O nativo emite o evento `FocoNativo` (`DeviceEventEmitter`) com o tag, positivo ou negativo.
2. `app/foco.ts` acha o ouvinte do tag → `ControleFoco.recebeu`/`perdeu` → `onFocus`/`onBlur` do componente.
3. Conforme o focável:
   - **Cartão** (`aoFocarCartao`): atualiza a zona, aplica escolha pendente, `memoria.guardar`, `antecipar` fotos.
   - **Item da coluna** (`aoFocarColuna`): `escolherNav` (estado React → render), `abrirColuna` (estado → render + animação), `apontarPalco`.
   - **Aba** (`aoFocarAba`): `escolherAba` (estado React → render).
4. `useTVEventHandler` (`app/teclas.ts`) recebe cada tecla, apertada e solta: ☰, ←, soltura do OK e `foco.conferir`.

Os passos 3 e 4 são onde está a dependência de JS por tecla.

## Limites já conhecidos (não repita)

- **Áudio no Fire Stick:** stream PCM (`IAudioStreamPlayback`) só abre com 16 × 2400 quadros (0,8 s de fila); todas as filas menores falham com `shared memory allocation failed`. Com ela, sons curtos saem atrasados e embolados. Use o `ISoundPlayer`, que toca na hora (Stick e VVD).
- **`com.amazon.audio.system` não entra no manifest** (decisão do usuário): com ele voltam os sons nativos do sistema por cima dos do app.
- **`ISoundPlayer`: não chame `stop()` e `play()` seguidos.** O app cai com SIGSEGV na biblioteca do sistema. `Sons.cpp` usa 4 tocadores por som em rodízio, sem parar nenhum.
- **Constantes IDL em C++** (`AudioUsage::MEDIA` etc.) viram símbolo indefinido: o build passa e o app aborta ao abrir. Construa pela string e confira com `llvm-nm -DC --undefined-only` (nenhum `apmf::iface`).
- **`IView` só na thread de UI** (`postToUi` em `FocoNativo.cpp`); o Vega não avisa quando a view existe (`montar` tenta a cada 16 ms).
- **`FocusManager.getFocused()` devolve sempre `undefined`**, e `FocusManager.focus` cedo demais é ignorado sem aviso.
- **Tirar o foco de um cartão com o OK apertado trava o direcional do `Carousel`.**
- **O `TMERROR` aparece no `loggingctl` do Stick** (no VVD também, com o log gravando desde a abertura: `loggingctl log -f`; o `loggingctl log -v <pacote>` guarda poucas linhas).
- **O som de borda foi removido** a pedido do usuário; não o traga de volta.

## Como repetir o teste

1. Trava temporária, por exemplo no fim de `index.js`:
   ```js
   setTimeout(() => { const fim = Date.now() + 5000; while (Date.now() < fim) {} }, 10000);
   ```
   Fique em 5 s ou menos, por causa do `AppNotResponding`.
2. Compile só o app (`npm run build:release`). Mudança em `foco-nativo/` pede também `vega build -b Release -t armv7` (Stick) ou `-t x86_64` (VVD) dentro de `foco-nativo/`. Com o VVD aberto, limite o build a 2 núcleos (`nice taskset -c 0,1`).
3. Instale no Stick (comandos e IPv6 na skill `vega-os-dev`) e mande teclas com um script empurrado ao aparelho (`vda push` + `vda shell sh`), com `date -u +%T.%3N` em cada tecla para cruzar com o log.
4. Retire a trava antes de qualquer commit.
