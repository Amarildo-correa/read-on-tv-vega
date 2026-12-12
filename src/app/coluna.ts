import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, Easing} from 'react-native';
import {useTemporizador} from './temporizador';
import {duracao, geo} from '../theme/tokens';

/**
 * Abertura da coluna de navegação. `empurra` desloca o palco; `recua` anula o deslocamento
 * no que tem de ficar parado. `estaNaColuna` diz se o foco continua nela.
 */
export function useColuna(estaNaColuna: () => boolean) {
  const [aberta, setAberta] = useState(false);
  const empurra = useRef(new Animated.Value(0)).current;
  const recua = useMemo(() => Animated.multiply(empurra, -1), [empurra]);
  const fechamento = useTemporizador();

  useEffect(() => {
    Animated.timing(empurra, {
      toValue: aberta ? geo.railAberta - geo.rail : 0,
      duration: duracao.coluna,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [aberta, empurra]);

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
