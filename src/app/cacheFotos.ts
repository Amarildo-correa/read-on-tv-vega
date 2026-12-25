import {useEffect} from 'react';
import {FocoNativo} from '@amazon-devices/foco-nativo';
import {useKeplerAppStateManager} from '@amazon-devices/react-native-kepler';
import {esquecerAntecipadas} from './antecipacao';

/** Apaga do armazenamento as fotos baixadas quando o app vai para segundo plano. */
export function useLimparFotos(): void {
  const estadoDoApp = useKeplerAppStateManager();

  useEffect(() => {
    const mudanca = estadoDoApp.addEventListener('change', (estado) => {
      if (estado === 'background') {
        esquecerAntecipadas();
        FocoNativo.limparCacheDeFotos();
      }
    });
    return () => mudanca.remove();
  }, [estadoDoApp]);
}
