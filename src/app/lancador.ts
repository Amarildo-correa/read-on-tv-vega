import {useEffect} from 'react';
import {
  ContentLauncherServerComponent,
  ContentLauncherStatusType,
  type IContentLauncherHandler,
} from '@amazon-devices/kepler-media-content-launcher';
import {useComponentInstance} from '@amazon-devices/react-native-kepler';
import {pedidoDoLancador} from '../domain/pedido';
import {avisarConta, responderConta} from '../services/contaFireTv';
import {pedir} from './pedidos';

/**
 * Content Launcher: recebe o que a Alexa ou a busca do Fire TV mandam abrir ou procurar no app
 * (docs/voz-alexa.md). Uma vez, na raiz do app.
 */
export function useLancador(): void {
  const componente = useComponentInstance();

  useEffect(() => {
    const fabrica = new ContentLauncherServerComponent();
    const tratador: IContentLauncherHandler = {
      async handleLaunchContent(busca, autoPlay) {
        const pedido = pedidoDoLancador(
          busca.getParameterList().map((p) => ({
            tipo: p.getParamType(),
            valor: p.getValue(),
            ids: p
              .getExternalIdList()
              .map((i) => ({nome: i.getName(), valor: i.getValue()})),
          })),
          autoPlay,
        );
        console.log('[lancador] ' + JSON.stringify({autoPlay, pedido}));
        if (pedido) {
          pedir(pedido);
        }
        // Responde já: a carga das notícias pode demorar mais do que o sistema espera.
        return fabrica
          .makeLauncherResponseBuilder()
          .contentLauncherStatus(
            pedido
              ? ContentLauncherStatusType.SUCCESS
              : ContentLauncherStatusType.URL_NOT_AVAILABLE,
          )
          .build();
      },
    };
    try {
      fabrica.getOrMakeServer().setHandlerForComponent(tratador, componente);
      console.log('[lancador] pronto');
    } catch (e) {
      // O VVD não tem o Content Launcher: o resto do app segue.
      console.error('[lancador] falhou: ' + String(e));
    }
    responderConta(componente).then(avisarConta);
  }, [componente]);
}
