# Notificações no Fire TV (ADM)

O Read on TV mostra avisos por cima de qualquer app, mesmo fechado. A mensagem vem do Amazon Device Messaging (ADM), e o
aviso é o toast do próprio Fire TV. Validado num Fire TV Stick com Vega OS 2.1, em modo desenvolvedor, em 2026-12-23.

## Caminho da mensagem

1. O app, ao abrir, registra o aparelho no ADM e recebe um **ID de registro** (log `[adm]`).
2. Alguém envia uma mensagem para esse ID.
3. O Vega abre a tarefa sem tela do app (`task.js`), num processo à parte, com o app aberto ou fechado.
4. A tarefa pede o toast ao módulo nativo `NotificationManager`, e o Fire TV o desenha. Depois, o app toca o som do aviso.
5. Se o sistema recusar o toast, a tarefa guarda o recado no AsyncStorage por 60 s, e o app aberto o mostra no toast dele.

| Arquivo | Papel |
|---|---|
| `src/app/notificacoes.ts` | registro no ADM (`useNotificacoes`) e a tarefa (`receberSemTela`) |
| `src/services/registroAdm.ts` | manda o ID de registro ao servidor (desligado: sem endereço) |
| `src/services/toastSistema.ts` | o toast do Fire TV |
| `src/services/caixaAdm.ts` | a reserva, quando o toast é recusado |
| `src/domain/notificacao.ts` | título, corpo e tempo na tela da mensagem (funções puras) |
| `src/services/somAviso.ts` | o toque da notificação |
| `task.js` | liga a tarefa ao `[[components.task]]` do `manifest.toml` |
| `foco-nativo/react-native.config.js` | liga a biblioteca do `NotificationManager` ao app |
| `scripts/compilar.js` | põe a API key no manifesto só durante o build |

## Enviar um aviso de teste

1. Configure a API key ([adm-api-key.md](adm-api-key.md)), rode `npm run build:release`, instale e abra o app uma vez.
2. Pegue o ID de registro no log do Stick: `loggingctl log -f -v com.readontv.vega`, linha `[adm] id de registro`.
3. No [console do ADM](https://developer.amazon.com/adm/console), preencha o Client ID e o Client Secret (em Web Settings
   do perfil de segurança "Read on TV") e o ID de registro.
4. Escolha **Notification message**, preencha `title` e `body`, e envie. O toast aparece em cerca de 5 s.
   Para mudar o tempo na tela, escolha **Data & Notification message** e acrescente o par `time`, em segundos.

O Client ID é o de Web Settings, não o que vem dentro da API key. O console apaga o formulário a cada envio. O ID de
registro pode mudar (mudou em 2026-12-25, sem causa confirmada): use sempre o do log. Não o publique.

**HTTP 200 não prova a entrega:** o ADM aceita o envio a um ID antigo, e nada chega. Se o aviso não aparecer, abra o app e
compare o ID com o do log.

**Use Notification message.** Ela aparece com o app aberto, fechado ou com a interrupção forçada
(validado no Stick em 2026-12-23).

## O toast

Conteúdo de `mostrarToast`, no formato do `useToastKepler`:

| Campo | Valor |
|---|---|
| `mTitle`, `mDescription` | `title` e `body`; sem `body`, a descrição repete o título, porque é obrigatória |
| `mIconUri` | `assets/image/icon.png` da `main`, por HTTPS (mover o arquivo quebra o ícone dos apps instalados) |
| `mLargeIconUri` | a URL HTTPS do campo `image` da mensagem; sem ele, o mesmo ícone |
| `mTimeout` | o par `time` de `data`, em segundos; sem ele, 20 s |
| `mLaunchTargets` | botão "Abrir Read on TV", para `pkg://com.readontv.vega.main`; com o par `materia` (o `id` da notícia) em `data`, para `readontv://materia?id=...`, que abre a Matéria (`src/app/link.ts`) |
| `mChannel.name` | o desenho: `MenuToastRenderTemplate` (com botão) ou `SimpleToastRenderTemplate` |
| `mChannel.kind` | `kindDescriptor: 5`, o tipo toast |

O hook oficial [`useToastKepler`](https://developer.amazon.com/docs/react-native-vega/0.83/usetoastkepler) faz o mesmo
pedido, mas a tarefa não tem tela e não pode usar hooks. Por isso o app chama o módulo direto.

## Som

O toast do Vega não tem campo de som, e o `sound` e o **Use default notification settings** do console não mudam isso.
O app toca o seu (`aviso`: campainha de bicicleta "trim-trim", 1,15 s, gerada em `Timbres.h`) ao receber a mensagem
(`src/services/somAviso.ts`) e segura a tarefa por 1,5 s para o toque terminar. Validado no Stick em 2026-12-23, com o
app aberto e fechado. Mudou o `foco-nativo`: rode `npm run build:nativo` antes do build do app.

## Armadilhas

- **Só o tipo toast passa.** Notificação comum (`INFORMATION`) volta com `No Permission Error`, mesmo com
  `com.amazon.notification.privilege.post` no manifesto. Pedir essa permissão com `requestPrivilege` responde `DENY` sem
  perguntar nada, e o toast funciona assim mesmo.
- **O módulo precisa ser ligado à mão.** Nenhum pacote da Amazon liga `libkeplerscript-notification-manager-lib-1.so` ao
  app. Sem a entrada em `foco-nativo/react-native.config.js`, o módulo não existe, e só importar `useToastKepler` fecha o
  app ao abrir. A documentação não avisa.
- **`@amazon-devices/expo-notifications` não ajuda:** usa o mesmo módulo, também não o liga e traz dezenas de pacotes.
- **O log da tarefa quase não aparece** no `loggingctl`. Para saber se ela rodou, procure
  `amazon-device-messaging-receiver` e, logo depois, `com.amazon.notification.renderer.ui`.

## Envio do ID ao servidor

A cada abertura, o app manda `{"id": "..."}` por POST ao `URL_REGISTRO` (`src/services/registroAdm.ts`). Vazio, como
hoje, não envia nada. O servidor ainda não existe. Como o ID muda, ele deve guardar sempre o mais recente e apagar os que o
ADM recusar.

## O que falta

- **Servidor:** hoje o envio é manual, um aparelho por vez. O app já sabe mandar o ID (acima); falta o servidor, que guarda
  os IDs e o Client Secret, que nunca vai para o app.
- **Appstore:** a versão da loja tem outra assinatura e precisa de outra API key. As assinaturas ficam no Developer Console:
  My Apps > o app > Release Tracks > View > Appstore Certificate Hashes. O toast nunca foi testado num app da loja: confira
  com o Live App Testing.
- **Stick em repouso:** não testado.
- **Privacidade:** os textos do site (`web/sobre/`, `web/ajuda/`) e do app (`domain/catalogo.ts`) informam o registro no ADM
  e a coleta das gravações de voz. Se um dos dois mudar, atualize os três.
