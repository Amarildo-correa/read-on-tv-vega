/**
 * Toast do próprio Fire TV, que aparece por cima de qualquer app, mesmo com o Read on TV fechado.
 * Chama o módulo nativo `NotificationManager`, ligado em foco-nativo/react-native.config.js, porque
 * a tarefa do ADM não tem tela e não pode usar o hook oficial `useToastKepler`. Pede
 * `com.amazon.notification.privilege.post` no manifest. Só o tipo toast é aceito: o Vega nega os
 * outros a apps de fora da Amazon.
 */
import {TurboModuleRegistry} from '@amazon-devices/keplerscript-turbomodule-api';
import type {KeplerTurboModule} from '@amazon-devices/keplerscript-turbomodule-api';

interface NotificationManager extends KeplerTurboModule {
  post: (conteudo: Object) => Promise<Object>;
}

const ICONE =
  'https://raw.githubusercontent.com/Amarildo-correa/read-on-tv-vega/main/assets/image/icon.png';
/** Segundos na tela quando a mensagem não pede outro (o `ToastKeplerDuration.LONG` tem 8). */
const DURACAO = 20;
const TIPO_TOAST = 5;

/** Mostra o toast com o botão de abrir o app; falha com erro se o sistema recusar. */
export async function mostrarToast(
  titulo: string,
  corpo: string,
  segundos = DURACAO,
  imagem = ICONE,
  link = 'pkg://com.readontv.vega.main',
): Promise<void> {
  const modulo = TurboModuleRegistry.get<NotificationManager>(
    'NotificationManager',
  );
  if (!modulo) {
    throw new Error('o app não tem o módulo NotificationManager');
  }
  // Mesmo formato do `useToastKepler`; o nome do canal escolhe o desenho (com botão).
  await modulo.post({
    mTitle: titulo,
    // O sistema exige a descrição.
    mDescription: corpo === '' ? titulo : corpo,
    mIconUri: ICONE,
    mLargeIconUri: imagem,
    mTimeout: segundos,
    mLaunchTargets: [
      {
        appUri: link,
        title: 'Abrir Read on TV',
        iconUri: ICONE,
        visit(visitante: {visitApp: (alvo: Object) => void}) {
          visitante.visitApp(this);
        },
      },
    ],
    mChannel: {
      name: 'MenuToastRenderTemplate',
      description: 'Avisos do Read on TV',
      importance: {importance: 'NORMAL'},
      kind: {
        kindDescriptor: TIPO_TOAST,
        visit(visitante: {visitToast: (tipo: Object) => void}) {
          visitante.visitToast(this);
        },
      },
    },
  });
}
