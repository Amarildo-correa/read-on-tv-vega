import {useEffect, useRef} from 'react';
import {Animated, Easing} from 'react-native';
import {duracao} from '../theme/tokens';

/**
 * A abertura e o fechamento da coluna e do menu de contexto: um valor que vai de 0 (fechado)
 * a 1 (aberto), e cada um o converte no seu movimento. `aoFechar` roda quando a saída termina;
 * tem de ser estável, senão a animação recomeça a cada render.
 */
export function useDeslize(aberto: boolean, aoFechar?: () => void) {
  const valor = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(valor, {
      toValue: aberto ? 1 : 0,
      duration: duracao.coluna,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({finished}) => {
      if (finished && !aberto) {
        aoFechar?.();
      }
    });
  }, [aberto, aoFechar, valor]);

  return valor;
}
