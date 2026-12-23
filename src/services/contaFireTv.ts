/**
 * Account Login: diz ao Fire TV se há alguém conectado no app, companheiro obrigatório do Content
 * Launcher. O Read on TV é gratuito e sem cadastro: a resposta é sempre "conectado", e por isso não
 * há estado a guardar entre a tela e o serviço (service.js).
 */
import {
  AccountLoginServerComponent,
  StatusType,
  type IStatus,
} from '@amazon-devices/kepler-media-account-login';
import type {IComponentInstance} from '@amazon-devices/react-native-kepler';

const fabrica = new AccountLoginServerComponent();

const conectado = (): IStatus =>
  fabrica.makeStatusBuilder().status(StatusType.SIGNED_IN).build();

/** Responde ao sistema quando ele pergunta; usado pela tela e pelo serviço. */
export async function responderConta(
  componente: IComponentInstance,
): Promise<void> {
  try {
    fabrica
      .getOrMakeServer()
      .setHandlerForComponent(
        {handleReadStatus: async () => conectado()},
        componente,
      );
  } catch (e) {
    console.error('[conta] falhou: ' + String(e));
  }
}

/** Avisa o sistema, na abertura do app. */
export function avisarConta(): void {
  try {
    fabrica.getOrMakeServer().updateStatus(conectado());
    console.log('[conta] conectado');
  } catch (e) {
    console.error('[conta] aviso falhou: ' + String(e));
  }
}
