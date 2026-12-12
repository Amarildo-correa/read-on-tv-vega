import {useCallback, useMemo, useState} from 'react';
import {Animated} from 'react-native';
import {useDeslize} from './deslize';
import {useTemporizador} from './temporizador';
import {duracao, geo} from '../theme/tokens';

/**
 * Abertura da coluna de navegação. `empurra` desloca o palco; `recua` anula o deslocamento
 * no que tem de ficar parado. `estaNaColuna` diz se o foco continua nela.
 */
export function useColuna(estaNaColuna: () => boolean) {
  const [aberta, setAberta] = useState(false);
  const deslize = useDeslize(aberta);
  const empurra = useMemo(
    () =>
      deslize.interpolate({
        inputRange: [0, 1],
        outputRange: [0, geo.railAberta - geo.rail],
      }),
    [deslize],
  );
  const recua = useMemo(() => Animated.multiply(empurra, -1), [empurra]);
  const fechamento = useTemporizador();

  const abrir = useCallback(() => {
    fechamento.cancelar();
    setAberta(true);
  }, [fechamento]);

  // Sair de um item da coluna só fecha se o foco não foi para outro item dela.
  const aoSair = useCallback(
    () =>
      fechamento.agendar(() => {
        if (!estaNaColuna()) {
          setAberta(false);
        }
      }, duracao.trocaFoco),
    [fechamento, estaNaColuna],
  );

  return {aberta, empurra, recua, abrir, aoSair};
}
