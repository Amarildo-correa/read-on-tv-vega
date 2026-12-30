# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Read on TV: leitor das notícias da Agência Brasil (RSS) para Fire TV com Vega OS, em React Native 0.83 + TypeScript. É a reescrita de um app Lightning/Blits, guardado em `base/`.

## Comandos

VVD, Metro, teclas, captura de tela e logs: skill `vega-os-dev`. Os comandos `vega` pedem `source ~/vega/env` (ou o `vega.sh exec` da skill).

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

- **API key do ADM (notificações):** fica no `.env` (fora do Git; modelo em `.env.example`). Compile sempre por `npm run build:*`: o `scripts/compilar.js` a põe no `manifest.toml` durante o build e a tira no fim. Sem ela, o app compila, mas não recebe notificações. Nunca a escreva em arquivo versionado. Detalhes em `docs/adm-api-key.md`.
- Mudou só o C++ ou a interface do módulo: `npm run build:js && vega build -b Release` em `foco-nativo/` e depois o build do app. Fast Refresh não troca código nativo.
- Compilar o módulo (3 arquiteturas) com o VVD aberto já travou o PC (suspeita: memória do WSL). Compile uma por vez, com menos núcleos: `nice taskset -c 0-3 vega build -b Release -t x86_64` (VVD), depois `armv7` (Stick) e `aarch64`; assim funcionou com o VVD aberto, em cerca de 30 s cada. O pacote do app leva as três: se compilar só uma, as outras ficam com o módulo antigo.
- O lint passa com avisos conhecidos (`sdl-package-version-check-imports`, `missing-accessibility-hint`, `no-inline-styles`); o que não pode é erro.
- Botão Sky do controle: abre o app no Stick se ele for instalado com o código do Sky+ na loja (`docs/botao-sky.md`).
- Pacote `com.readontv.vega`; o componente, `com.readontv.vega.main`, tem de ser igual em `app.json` e `manifest.toml`.
- `index.js` chama `LogBox.ignoreAllLogs()`: erros e avisos não aparecem na tela, só no log.

## `base/`: referência, somente leitura

`base/` é o app Lightning/Blits original. Consulte-o para saber o comportamento e as medidas esperadas, mas não o edite nem o importe. Ele está fora do Git, do bundle (`metro.config.js`) e do TypeScript (`tsconfig.json`).

## Arquitetura

**Dados:** `services/agenciaBrasil.ts` pede os 12 feeds em paralelo → `services/rss.ts` lê o XML por regex (o Hermes não tem `DOMParser`) → `domain/materias.ts` junta, remove duplicados, separa por aba e monta as linhas.
- A carga é uma promessa única por sessão, usada pelas duas telas; só uma falha total a descarta. A Matéria busca pelo `id` nessa mesma lista, sem outro pedido à rede.
- A ordem de `FEEDS` em `domain/catalogo.ts` é prioridade: matéria repetida fica com a editoria do primeiro feed.
- `domain/` são funções puras, sem React. `catalogo.ts` concentra feeds, abas, destinos da coluna e ações do menu: item novo entra ali, não nos componentes.

**Telas:** a pilha em `App.tsx` tem só `Inicio` e `Materia`. Os outros destinos da coluna (Busca, Biblioteca etc.) não são rotas: são um `TelaDestino` dentro do Início (a Busca é a `TelaBusca`, abaixo); Configurações é a `TelaAjustes`, em duas colunas: `AJUSTES` à esquerda e, à direita, o título, a explicação e as opções do focado (como nas abas, focar escolhe, `useEscolhaAdiada` adia a montagem e `Pisca` cobre a troca; o estado é dela; `MemoriaAjustes` guarda entre destinos só as escolhas, e a posição volta ao 1º ajuste; `services/preferencias.ts` as grava no AsyncStorage, lido na abertura do Início; as escolhas ainda não têm efeito; item só de leitura tem `info` e nenhuma opção). Painel lateral novo usa `components/PainelLateral`.
- **Itens só de leitura** (Ajuda, Relatar, Sobre): uma página centrada na área da direita (texto à esquerda), com título, explicação, QR (`CartaoQr`, com `@amazon-devices/react-native-qrcode-svg`) e blocos, numa `Rolagem`. No Vega o direcional não rola texto (o `ScrollView` só leva o foco ao próximo focável), e a barra do Vega não aparece: a `Rolagem` desenha a sua, só o polegar, e ela é o único focável, que prende ↑ e ↓ e rola por código. Sem sobra não há barra, e o foco fica na lista. O título da direita não repete o nome da lista (há teste).
- **Busca** (`components/TelaBusca.tsx`): o texto digitado em tamanho de título no topo e, abaixo, um teclado do app (nunca o nativo nem `TextInput`), como o do YouTube: letras, `&123` para números e símbolos, ⌫, e ESPAÇO, LIMPAR e PESQUISAR com fundo (cantos retos). PESQUISAR procura nas matérias carregadas (título e editoria), pelo mesmo caminho dos pedidos de voz.
  - **Desempenho:** o texto e a faixa de variantes ficam em `Valor` (`app/entrada.ts`, `useSyncExternalStore`), fora do estado do React: digitar redesenha só o `Visor` e a `Faixa`. `Tecla` e `Grade` são `memo` e só mudam ao trocar de modo; o OK digita na hora, sem `useConfirmacao`.
  - **Organização:** `domain/busca.ts` (layout, variantes, edição do texto e a geometria `vizinho`/`vizinhoLateral`, puros e com cache), `app/buscaFoco.ts` (`destinoDe`, puro: para onde o foco vai) e `components/busca/` (`Tecla`, `Grade`, `Faixa`, `Visor`, `estilos`); a tela só orquestra. Letra, símbolo ou variante nova é dado em `domain/busca.ts`; os ids das teclas são pela posição (`linha-coluna`), e `v0`..`v4` são as casas da faixa.
  - **Faixa de variantes** (A, E, I, O, U, C): abre sobre a letra assim que ela recebe o foco; ↑ entra, ←/→ andam, ↓ volta, e o OK digita a variante em minúscula, fecha a faixa e devolve o foco à letra sem reabri-la. As letras com variantes levam o ↑ à faixa pelo `nextFocusUp` nativo: um pedido por código perde a corrida para o foco cartesiano nas letras que têm tecla acima (I, O, U). A `Faixa` fica sempre montada, e as casas sem uso têm largura 0 mas continuam `focusable`: trocar `focusable` com a view montada não chegava ao nativo no Stick (a faixa abria sem onde receber o foco), então só o layout muda; as pontas são de `destinoDe`. A tag do `v0` (`acima`) é relida a cada registro dele (`ouvirNos`), não só na montagem.
  - **Foco nas bordas:** o foco cartesiano do Vega anda dentro da grade; a `Grade`, a `Faixa` e o botão `Atualizar` (o mesmo grupo) ficam cada um em `TVFocusGuideView` com `trapFocus*` nos quatro lados, e quem sai por uma borda (ou pelas pontas da faixa, a partir da letra de origem) é `destinoDe`, que usa o mapa de saídas `Saidas` (`cima`, `baixo`, `esquerda`, `direita`: ids do controle de foco). O Início o declara em `SAIDAS_BUSCA` (hoje só `esquerda`, o botão Busca da coluna; as outras bordas prendem o foco). **Item focável novo acima, abaixo ou ao lado do teclado: uma entrada nesse mapa**, sem mexer na tela. Há teste (`test/buscaFoco.spec.ts`).
  - **Acessibilidade:** teclas são `button` com `aria-label` falado ("Letra A", "Número 1", "Apagar"); o texto é uma região `aria-live="polite"` ("Texto digitado: …").
  - **Histórico de voz** (`components/busca/Historico.tsx`, `domain/historico.ts`, `services/historicoVoz.ts`): coluna à direita do teclado, do texto mais novo ao mais antigo (20 no máximo, os que o servidor guarda), num `Carousel` vertical com `selectionStrategy="anchored"`, como as linhas do Início (o foco fica no 1º lugar e o trilho rola até o fim da lista; não há regra de "últimos N": o `pinned` e vãos falsos no fim deram foco duplo e foco perdido). Cada item tem ícone `historico`, até 2 linhas (`...` depois), altura da própria 1 ou 2 linhas (sem altura fixa, para o vão ser igual) e encolhe ao OK (`useBotao`), que não faz mais nada; a tag da tecla à esquerda vai por contexto, não pelo `renderItem`.
    - **O app não guarda o histórico** (nada no AsyncStorage): cada abertura da Busca começa vazia, e a lista só vem do servidor no PC (`GET /historico`, `buscarHistorico`), pelo botão `Atualizar`. Vazio, a coluna não aparece. Os ids (1, 2, 3...) e a falha (`falha`, "áudio curto ou baixo demais") são do servidor, e o item aparece como `id: texto` (`rotuloDoItem`); `falha` usa `cor.suave`.
    - **`Atualizar`** (`components/busca/Atualizar.tsx`, `FOCO_ATUALIZAR`/`ID_ATUALIZAR`) é a 1ª linha do mesmo grupo do teclado e o 1º item alcançável da Busca (a entrada do foco). Ele busca a lista, a troca por inteiro e remonta a coluna (`key` do `vista`), que nasce no topo; servidor fora: o toast `TEXTO_SEM_HISTORICO` e a lista mostrada fica. O guia o prende, e as saídas são de `destinoDe` (↓ vai à tecla `0-0`, ← e → são as `Saidas`, ↑ não vai a lugar nenhum); o ↑ da 1ª linha de teclas e da faixa leva a ele por `saidas.cima` na `TelaBusca`.
    - **`memoriaLista`** (ref da `TelaBusca`): o id do último item da lista que teve o foco (`lembrar`, avisado pelo item). O → do teclado, pelas `Saidas` (`direita`), volta a ele; sem ele, ou depois de `Atualizar`, entra no 1º item. Como a lista só rola quando o foco anda por ela, o último item focado continua montado enquanto o foco está no teclado (pedir um id fixo, o do 1º, travava o → com a lista rolada). Ao sair da Busca a tela desmonta e a lista e a variável somem.
    - A coluna nasce no topo a cada montagem e o ← do item vai ao botão `Atualizar` pelo `nextFocusLeft` nativo; as outras bordas prendem. Se um `Atualizar` termina com o foco na lista (a coluna remonta e o item focado sai da árvore), a tela devolve o foco ao botão (`naLista`, avisado pelo `lembrar` do item); um segundo aperto durante a busca não faz nada.
- **Gravação de voz** (**desligada**: `GRAVACAO_DE_VOZ = false` em `app/voz.ts`; o que segue vale com `true`) (`app/voz.ts`, `useVoz` na raiz do `App`: vale em **todas** as telas, não só na Busca): ao segurar o botão da Alexa no controle, o app grava o microfone (`AudioRecordStream` de `@amazon-devices/keplerscript-audio-lib`, PCM 16 kHz) até a soltura e manda o WAV em base64 (`domain/wav.ts`) por `fetch` a `localhost:8099/voz`. O servidor é só para desenvolvimento (`~/gravacoes-voz/servidor.py`, fora do Git, com Whisper local, modelo `medium`) e responde com o texto. O servidor também guarda o histórico (`~/gravacoes-voz/historico.json`, com os ids, inclusive o aviso de gravação sem texto) e o serve em `GET /historico`: ele é a fonte única do histórico do VVD e do Stick, e o app o busca só pelo botão `Atualizar` da Busca. Falhas do app (sem som, servidor fora) viram toast, por `app/avisos.ts` (`avisarDeFora`; o Início os mostra); o "sem som" também vai ao servidor (`POST /sem-som`), que o põe no histórico como falha, e o servidor fora, não. Antes, `vega device start-port-forwarding -d <IP>:5555 --port 8099 --forward false`.
  - **Servidor "offline" no VVD:** o VVD também precisa do encaminhamento reverso (`vega device start-port-forwarding -d VirtualDevice --port 8099 --forward false`), que ele perde ao reiniciar; o servidor roda como serviço do usuário (`systemctl --user is-active servidor-voz`).
  - **O botão não chega ao app:** o sistema o entrega como `KEY_SEARCH` a processos dele, e o `useTVEventHandler` não recebe `ASSISTANT` nem `VOICECOMMAND`. O sinal é o `blur` do `useKeplerAppStateManager` (a Alexa+ é a única janela por cima do app). Ela dispara `blur`/`focus`/`blur` em menos de 0,1 s, então o `focus` não encerra a gravação.
  - **A soltura também não chega:** o fim é o microfone entregar zero absoluto (o ambiente nunca é zero), 10 blocos de 0,1 s seguidos (a Alexa o deixa em zero por uns 0,6 s logo no começo; com 3, a gravação saía cortada); sem nenhum som em 2 s, descarta; teto de 30 s.
  - **Permissão** (`com.amazon.audio.privilege.microphone.access`, `[[wants.privilege]]` no manifest): pedida 6 s depois de abrir, por `SecurityManager.requestPrivilege`. Pedida na abertura, o app passa à frente, fecha a janela do sistema e a resposta é `DENY`. Cada instalação a apaga; aceite de novo na TV. Sem ela, o app não grava.
  - O áudio não é guardado no aparelho. A Alexa+ continua ouvindo e respondendo; se ela abrir outro app, o texto pode não chegar. Não está pronto para publicar: o destino é o PC de desenvolvimento e o pedido do microfone, na abertura. O console do JS no Release só aparece pelo `loggingctl log -f -v com.readontv.vega` (linhas `[voz]`).
- **Pedidos de voz** (guia e testes em `docs/voz-alexa.md`): o Content Launcher (`app/lancador.ts`) e a fala transcrita (`app/voz.ts`) viram um `Pedido` (`domain/pedido.ts`, puro), atendido por `app/pedidos.ts`: abre a Matéria, ou a Busca do Início (`ouvirBuscas`): o texto vai ao título e os cartões, numa camada opaca por cima do teclado (`components/busca/Resultados.tsx`). A Busca continua montada por baixo: o Voltar só tira a camada (`comResultados`, no Início) e devolve o foco a PESQUISAR, com o texto pronto para editar. Origem nova de pedido: chame `pedir`, sem navegar por conta própria (ele espera a navegação existir).
  - O `partner-id` do manifest é um marcador nosso: a Alexa só envia pedidos a apps com catálogo aprovado pela Amazon. Teste com o `kcp-cli-v2`, só no Stick.
  - `service.js` é o serviço sem tela do Account Login (sempre conectado), no runtime `react_native_kepler_headless_4`.
- **Notificações** (`app/notificacoes.ts`; guia, envio de teste e armadilhas em `docs/notificacoes.md`): a mensagem do ADM abre a tarefa sem tela de `task.js`, num processo à parte, com o app aberto ou fechado, e ela mostra o toast do Fire TV (`services/toastSistema.ts`, módulo `NotificationManager`). Se o sistema recusar, o recado vai ao AsyncStorage (`services/caixaAdm.ts`), que o app aberto confere a cada 2 s e mostra por `avisarDeFora`.
  - O Vega só aceita de nós o tipo **toast** (`kindDescriptor: 5`); notificação comum volta com `No Permission Error`.
  - A tarefa não tem tela: nada de hooks nem de componentes nela, e a memória não é a do app (use o AsyncStorage).
  - **Não remova `NotificationManagerLib` de `foco-nativo/react-native.config.js`:** é o que liga a biblioteca do sistema ao app. Sem ela não há toast, e importar `useToastKepler` fecha o app ao abrir.
  - A cada abertura, `services/registroAdm.ts` manda o ID de registro ao servidor (`URL_REGISTRO`; vazio, como hoje, não envia nada). O ID muda, e o ADM responde 200 mesmo para um ID antigo.
  - Envie sempre Notification message (`title`, `body`): aparece com o app aberto ou fechado. O par opcional `time` em `data` é o tempo na tela, em segundos (sem ele, 20). O campo `image` (URL HTTPS) é a imagem grande do aviso; sem ele, o ícone do app. O par opcional `materia` em `data` (o `id` da notícia) faz o botão do aviso abrir `readontv://materia?id=...` (deep link, `app/link.ts`), por cima do Início, que continua montado. Todo aviso toca o som `aviso` do `foco-nativo` (`services/somAviso.ts`): o toast do Vega não tem som próprio.
- **Deep link** da Busca (`readontv://search?q=...`): um pedido `procurar`, pelo mesmo caminho da voz.
- **Deep link** (`readontv://materia?id=...`): abre a Matéria por cima do Início; é o que o botão da notificação usa. `domain/link.ts` monta e lê o link; `app/link.ts` o recebe com o app fechado (`getInitialURL`) ou aberto (evento `url`), sem pacote além do `Linking`. A `uri` é declarada no `manifest.toml` em `[[message]]`, `[[offers.message-target]]` e `[[offers.module]]`, igual nas três e sem o `?id=`. Tela nova por link: outra `uri` nos três e o tratamento em `link.ts`. Notícia fora dos feeds cai no aviso de matéria ausente. Para testar sem notificação: `vega exec vda -s <aparelho> shell "vmsgr send 'readontv://materia?id=<id>'"`.
- **Site** (`web/`, GitHub Pages): `ajuda/`, `relatar/` e `sobre/` são as páginas dos QR. O código de diagnóstico (`domain/diagnostico.ts`: versão + feeds que falharam) vai no QR de Relatar ou é digitado no site, que o decifra em `web/relatar/script.js` e abre um issue preenchido no GitHub. Mudou `FEEDS` ou o formato: mude os dois (há teste). O Início continua montado quando a Matéria abre, e é isso que preserva as listas e a posição; o foco, quem devolve é o Início. A pilha não tem transição: a troca de rota (Início ↔ Matéria) é a cortina de `components/TrocaDeView`, e a troca de item da coluna (destino), de aba e de ajuste é a piscada `components/Pisca` (`duracao.pisca`): um retângulo na cor do fundo, por último no pai, que cobre e some quando a `chave` muda (só a opacidade dele anima, sem camada para o conteúdo todo; `usePisca`, em `app/pisca.ts`, espera 2 quadros para a view pesada ser desenhada). No Início cobre o palco inteiro (por `destino.id`) e, na troca de aba, só as linhas; na `TelaAjustes`, a página ou as opções. View nova precisa de uma das duas, e a troca de conteúdo nunca tem outra animação.

**Divisão entre nativo e JS:** o foco direcional é do Vega; o que acontece a cada mudança de foco (som e visual) é do Turbo Module em `foco-nativo/`, sem o React redesenhar nada; o JS fica com a lógica de tela.

| Coisa | Quem faz |
|---|---|
| Mover o foco | Vega (foco cartesiano, `Carousel`, `TVFocusGuideView`) |
| Visual de foco | nativo, pela opacidade de duas camadas |
| Sons do direcional, OK, ☰ e Voltar | nativo, sem JS |
| Zonas, memória de posição, seleção de aba e destino, menu | JS, avisado do foco por evento |

**Módulo nativo** (`foco-nativo/`, pacote `file:./foco-nativo`, na arquitetura do `~/apps/idl-turbo-module`; o app importa o `dist/`):
- Interface (`src/FocoNativo.ts`): `ligar(tag, focoTag, repousoTag)` e `desligar` por focável; `forcar(tag, modo)` prende o desenho; `tocar(som)` e `silenciar(ms)`; `paraSegundoPlano(id)`, abaixo; `limparCacheDeFotos()` (ver Listas).
- `FocoNativo.cpp` expõe os métodos, `Focaveis.cpp` escuta foco, teclas e Voltar, `Timbres.h` sintetiza os sons (tema "mecânico": estalos de teclado mecânico, e no OK o clique do botão esquerdo do mouse, apertando e soltando; o `aviso` das notificações é uma campainha de bicicleta, "trim-trim"; C++ puro, dá para gerar os WAV no PC), e `Sons.cpp` os gera em memória (PCM 48 kHz), grava cada um como WAV em `/tmp` na abertura e os toca com `ISoundPlayer`.
- **Áudio no Fire Stick:** use `ISoundPlayer`, não stream PCM. O Stick recusa stream com fila curta (`shared memory allocation failed`) e só aceita 16 × 2400 quadros (0,8 s), em que um som curto espera a fila encher e sai atrasado e embolado com os seguintes. O `ISoundPlayer` toca na hora (validado no Stick e no VVD em 2026-12-14).
- **Threads:** os métodos voltam na hora; `IView` só na thread de UI (`postToUi`); o áudio tem thread própria.
- **Nunca `stop()` + `play()` seguidos num `ISoundPlayer`:** o app cai com SIGSEGV dentro da biblioteca do sistema (visto no VVD segurando o direcional). `Sons.cpp` mantém 4 tocadores por som, em rodízio, e não para nenhum; um tocador só é reusado 300 ms depois.
- **Montagem:** o Vega não avisa quando a view existe, e o pedido do JS pode chegar antes. `montar` tenta a cada 16 ms (até 120 vezes) as três views; `desligar` cancela o pendente.
- **Voltar no Início:** fecha primeiro o que estiver aberto (menu, coluna, resultados da Busca, opções de um ajuste). Com tudo fechado, abre o alerta de saída (`components/DialogoAlerta`, no `Modal` do `react-native`; estado em `app/dialogoSaida.ts`): Cancelar (foco inicial) e Voltar o fecham e devolvem o foco a quem o tinha; Sair manda o app para segundo plano, vivo, e aparece o app anterior ou a tela inicial. Com o `Modal` aberto o `BackHandler` não recebe o Voltar, que chega pelo `onRequestClose`. O alerta ainda não foi validado no VVD nem no Stick; o segundo plano, validado no VVD em 2026-12-24 e no Stick em 2026-12-25.
  - `paraSegundoPlano` chama `IInteractiveComponentInstance::requestBack()`; não foi encontrada uma função equivalente em JS. `false`: não deu para pedir, e o Início chama o `exitApp()`, que encerra o app. `true`: o pedido foi feito, mas a Amazon avisa que o sistema pode deixar o app na tela.
  - O `id` de `useComponentInstance()` é lido como o endereço da instância. Não é documentado (visto no SDK 2.0.15159): ao atualizar o SDK, teste o Voltar.
  - Em segundo plano, o sistema pode encerrar o app quando um terceiro app abre (visto no VVD, também com a Home).
  - Para conferir: `vega exec vda shell vlcm list`. `NOT_VISIBLE` é segundo plano; `STOPPED` ou fora da lista, encerrado. `vega exec vda shell vmsgr send pkg://com.readontv.vega.main` traz o app de volta no mesmo processo.
- **Foco para o JS:** `addFocusChangeListener` toma o lugar do `onFocus`/`onBlur` do React, então o módulo emite o evento `FocoNativo` no `DeviceEventEmitter`: o tag, positivo ao ganhar e negativo ao perder.
- **Constantes IDL** (`AudioUsage::MEDIA` etc.) viram símbolo indefinido: o build passa e o app aborta ao abrir. Construa pela string e confira com `llvm-nm -DC --undefined-only` (nenhum `apmf::iface`).
- **Manifest:** `com.amazon.audio.stream` e `.control` (os sons), o privilégio de microfone da gravação de voz (ver Busca) e os do ADM e do toast (ver Notificações). **Não adicione `com.amazon.audio.system`** (decisão do usuário): com ele voltam os sons nativos por cima dos do app.
- O `TMERROR` do módulo aparece no `loggingctl log -f` como `KeplerScript.TurboModule: [FocoNativo] …` (visto no Stick em 2026-12-25).

**Focável novo:** use `useBotao` (botões e abas) ou `useFocavel` (cartão), que registram no controle da tela e no nativo. São duas aparências sobrepostas:

```tsx
const botao = useBotao(id, escala.pressBotao, {onFocus, onBlur});
<Pressable {...botao.props}>
  <Animated.View style={botao.estilo}>
    <Camadas destaque={botao.destaque} repouso={botao.repouso} desenhar={(emFoco) => ...} />
  </Animated.View>
</Pressable>
```

- **Não use `onFocus`/`onBlur` no `Pressable`:** passe os avisos ao hook.
- Não guarde "focado" em estado nem mude estilo por foco no React: desenhe os dois e deixe o nativo alternar. No `Cartao`, as camadas são à mão e só repetem o que muda (título e moldura, não a foto).
- Nas camadas, **nada de `opacity` no estilo** (anula a do nativo) e sempre `collapsable={false}`. Até o nativo assumir, as duas aparecem, o que a splash, a cortina e a piscada escondem: item que monta à vista precisa de uma dessas coberturas.
- Para prender o desenho (menu de contexto aberto, ação inicial do menu), use `desenho` (`DESENHO.repouso`/`foco`).
- Guarde ids, não nós: o `Carousel` recicla as views.

**Foco e teclas:** é a parte mais delicada; a lógica está em `screens/Inicio.tsx`, `app/foco.ts`, `app/menuContexto.ts`, `app/coluna.ts` e `app/teclas.ts`.
- Por código, o foco só se move pelo `ControleFoco` (`foco.pedir(id)`), nunca com `FocusManager.focus` direto: o Vega ignora sem avisar um pedido feito cedo demais, e o controle repete até o evento de foco confirmar. Esse foco é mudo (`duracao.semSomFoco`).
- O Vega não restaura o foco ao voltar de uma tela nem quando o focado desmonta. Quem devolve é o Início (`recuperarFoco`); a cada tecla, `foco.conferir` recupera o foco se ele não estiver em lugar nenhum.
- Nunca tire o foco de um cartão com o OK apertado: o `Carousel` não vê a soltura e para de responder ao direcional. Por isso o menu de contexto só recebe o foco na soltura da tecla (`aoSoltarOk`, de `teclas.ts`), não no `onPressOut`, que não garante a tecla solta; até lá o foco é só desenhado (`destacado`) e o menu não aceita ação.
- Focar já seleciona, sem OK: uma aba troca as linhas, e um item da coluna troca o destino. A seleção aparece na hora (`vista`), mas o conteúdo só monta depois de `duracao.assentar` (`aplicada`, em `app/escolha.ts`). O OK leva o foco ao conteúdo: na coluna, ao último cartão (Início) ou ao botão da tela; numa aba, ao 1º cartão dela.
- A ref `zona` diz onde está o foco e decide o que ☰ e Voltar fazem; se o menu está aberto, quem diz é só `useMenuContexto`. Uma área focável nova precisa atualizá-la no aviso `onFocus`.
- O OK segurado é o `onLongPress` do `Pressable`, que já cancela o `onPress` da soltura. `teclas.ts` cuida só do ☰, do ←, da soltura do OK, e da conferência do foco. Com o menu de contexto aberto, ← e Voltar o fecham, e ☰ o fecha e vai para a coluna.
- O encolher do OK é `useEscalaPress`, não o do `Carousel`, que não se desfaz com o OK apertado.
- O Vega pode entregar o mesmo evento de tecla duas vezes; `teclas.ts` e `Sons.cpp` tratam isso. Teste ☰ no build Release: no Debug ela abre o menu de desenvolvimento.

**Sons:** todos são próprios. O do direcional toca na chegada do foco; OK e ☰, na soltura. Não há som de borda (removido a pedido do usuário). O `aviso` toca na chegada de uma notificação (ver Notificações).
- Eles **não** seguem o ajuste "sons do sistema": sem `com.amazon.audio.system`, `areSystemSoundsEnabledAsync` responde sempre `false` (medido no VVD), e obedecê-lo deixaria o app mudo.

**Listas:** tudo é `Carousel` (`@amazon-devices/vega-carousel`): as linhas são um vertical de `Trilho`s, cada um com o seu horizontal, e as abas são outro horizontal (`components/Abas.tsx`).
- O `Carousel` só redesenha um item quando a chave dele muda. Estado que muda com o item montado vai por contexto (`ContextoAbas`), não pelo `renderItem`.
- Quantos itens ficam montados está em `trilho`, `linhas` e `abas`, em `theme/tokens.ts`.
- As fotos são `Image` do `react-native` (`resizeMode="cover"`, sem prioridade). Ao focar um cartão, `app/antecipacao.ts` faz `Image.prefetch` das que vêm logo depois do que está montado; a janela sai de `trilho`, `linhas` e `antecipacao`.
- Em segundo plano, `app/cacheFotos.ts` apaga do armazenamento as fotos baixadas (`FocoNativo.limparCacheDeFotos`, que chama o `IImageCacheManager` do Vega, o mesmo do `clearDiskCache` do expo-image, sem os MB dele); as que estão na memória ficam. Para conferir, `getStatus(url)` do `IImageCacheManager` diz se uma foto está em disco ou na memória (validado no Stick em 2026-12-25).
- Trocar de aba ou de destino desmonta as linhas. `domain/memoria.ts` guarda linha e cartão por aba, e a lista remonta na posição (`initialStartIndex`). Passe `initialStartIndex` só com valor fixo desde a montagem (`components/Linhas.tsx`): se mudar depois, os cartões se deslocam. O Topo não rola a lista: remonta na 1ª linha, com a mesma piscada da troca de aba (`pisca`).

## Convenções

- Código, comentários e textos em português.
- Cores, fontes, medidas e tempos vêm de `theme/tokens.ts`, nunca soltos no componente. As medidas são px de uma tela 1920×1080, convertidas por `u()`.
- `cor.foco` (amarelo) é exclusiva do foco do controle.
- Em `duracao`, `passoCartao`, `passoLinha` e `passoAba` estão em segundos (unidade do `Carousel`); o resto, em ms.
- As fontes não vão no pacote: `services/fontes.ts` baixa a Inter da CDN (jsDelivr, num commit fixo do repositório) na 1ª abertura, e o `foco-nativo` a guarda em `/data/fontes` e a registra (`registerTypeface`, o que o `loadAsync` do expo-font faz). O app só se desenha depois (no máximo 3 s), e a splash fica até lá (no mínimo `duracao.abertura`); sem rede, usa a do sistema. O nome em `fonte` (tokens) é o do arquivo.
- Os ícones são traçados SVG escritos em `components/Icone.tsx`. Ícone novo entra também em `NomeIcone` (`domain/tipos.ts`).
- O alias `~/` só existe no Jest; use imports relativos.
- Módulo nativo `@amazon-devices/*` (o `foco-nativo` inclusive) usado em teste precisa de mock em `test/__mocks__/` e de entrada em `moduleNameMapper` (`jest.config.json`).
- No Jest as views não têm tag: para testar o registro de um focável, veja o último caso de `test/cartao.spec.tsx` (`createNodeMock`, `findNodeHandle` simulado e o evento `FocoNativo`).
