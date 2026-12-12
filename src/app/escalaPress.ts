import {useCallback, useMemo, useRef} from 'react';
import {Animated, Easing} from 'react-native';
import {duracao} from '../theme/tokens';

/** Encolhe enquanto o OK está apertado e volta ao soltar. */
export function useEscalaPress(apertada: number) {
  const valor = useRef(new Animated.Value(1)).current;

  const animar = useCallback(
    (para: number, ms: number) =>
      Animated.timing(valor, {
        toValue: para,
        duration: ms,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(),
    [valor],
  );

  const apertar = useCallback(
    () => animar(apertada, duracao.pressAperta),
    [animar, apertada],
  );
  const soltar = useCallback(() => animar(1, duracao.pressSolta), [animar]);
  const estilo = useMemo(() => ({transform: [{scale: valor}]}), [valor]);

  return {estilo, apertar, soltar};
}
