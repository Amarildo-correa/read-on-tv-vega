import {useEffect} from 'react';
import {AmazonDeviceMessagingServer} from '@amazon-devices/kepler-amazon-device-messaging';
import type {AmazonDeviceMessagingMessage} from '@amazon-devices/kepler-amazon-device-messaging';
import {
  imagemDaMensagem,
  materiaDaMensagem,
  partesDaMensagem,
  tempoDaMensagem,
  textoDaMensagem,
} from '../domain/notificacao';
import {linkDaMateria} from '../domain/link';
import {guardarRecado, retirarRecado} from '../services/caixaAdm';
import {enviarRegistro} from '../services/registroAdm';
import {tocarAviso} from '../services/somAviso';
import {mostrarToast} from '../services/toastSistema';
import {avisarDeFora} from './avisos';

/** Quanto a tarefa espera a mensagem que a acordou. */
const ESPERA_MENSAGEM = 5000;
/** De quanto em quanto tempo o app aberto olha a caixa. */
const CONFERIR_CAIXA = 2000;

/**
 * Mostra a mensagem no toast do Fire TV, com o app aberto ou fechado. Se o sistema recusar, guarda
 * o recado na caixa, e o app aberto o mostra.
 */
async function receber(mensagem: AmazonDeviceMessagingMessage): Promise<void> {
  console.log('[adm] mensagem: ' + JSON.stringify(mensagem));
  const {titulo, corpo} = partesDaMensagem(mensagem);
  if (titulo === '') {
    return;
  }
  const materia = materiaDaMensagem(mensagem);
  try {
    await mostrarToast(
      titulo,
      corpo,
      tempoDaMensagem(mensagem),
      imagemDaMensagem(mensagem),
      materia === undefined ? undefined : linkDaMateria(materia),
    );
  } catch (e) {
    console.error(
      '[adm] toast recusado: ' +
        (e instanceof Error ? e.message : JSON.stringify(e)),
    );
    await guardarRecado(textoDaMensagem(mensagem));
  }
  await tocarAviso();
}

async function mostrarRecado(): Promise<void> {
  try {
    const texto = await retirarRecado();
    if (texto !== '') {
      avisarDeFora(texto);
    }
  } catch (e) {
    console.error('[adm] falha ao ler a caixa: ' + String(e));
  }
}

/**
 * Registra este aparelho no ADM e confere a caixa de recados, a reserva do toast do sistema. O ID de
 * registro vai ao log (`[adm]`): é o que o console da Amazon pede para enviar.
 */
export function useNotificacoes(): void {
  useEffect(() => {
    const registrar = async () => {
      try {
        AmazonDeviceMessagingServer.registerHandler({handleOnMessage: receber});
        const id = await AmazonDeviceMessagingServer.registerAsync();
        console.log('[adm] id de registro: ' + id);
        await enviarRegistro(id);
      } catch (e) {
        console.error('[adm] registro falhou: ' + String(e));
      }
    };
    registrar();
    const conferir = setInterval(mostrarRecado, CONFERIR_CAIXA);
    return () => clearInterval(conferir);
  }, []);
}

/** Tarefa sem tela (task.js), aberta pelo sistema quando chega uma mensagem. */
export async function receberSemTela(): Promise<void> {
  console.log('[adm] tarefa aberta');
  AmazonDeviceMessagingServer.registerHandler({handleOnMessage: receber});
  try {
    await AmazonDeviceMessagingServer.waitForMessageHandlerCompletionAsync(
      new Date(Date.now() + ESPERA_MENSAGEM),
    );
  } catch (e) {
    console.error('[adm] tarefa falhou: ' + String(e));
  }
}
