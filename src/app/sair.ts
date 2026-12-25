import {BackHandler, Linking} from 'react-native';
import type {IKeplerAppStateManager} from '@amazon-devices/react-native-kepler';

// Tela inicial (launcher): o do Fire TV Stick e o do VVD, que tem outro nome.
const INICIO_STICK = 'pkg://com.amazon.smplighthouse.launcher.main';
const INICIO_VVD = 'pkg://com.amazon.keplerlauncherapp.main';
// O aviso de segundo plano chega depois do openURL (10 a 46 ms no VVD).
export const ESPERA_SAIDA_MS = 500;

/**
 * Abre a tela inicial, o que deixa o app em segundo plano, como na Home.
 * Se os endereços forem recusados, ou se o app não sair da tela, encerra.
 */
export function irParaInicio(app: IKeplerAppStateManager): void {
  const encerrar = () => {
    desistir();
    BackHandler.exitApp();
  };
  const prazo = setTimeout(encerrar, ESPERA_SAIDA_MS);
  const assinatura = app.addEventListener('change', (estado) => {
    if (estado === 'background') desistir();
  });
  function desistir() {
    clearTimeout(prazo);
    assinatura.remove();
  }
  Linking.openURL(INICIO_STICK)
    .catch(() => Linking.openURL(INICIO_VVD))
    .catch(encerrar);
}
