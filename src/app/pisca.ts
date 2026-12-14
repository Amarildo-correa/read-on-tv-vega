import {useLayoutEffect, useRef} from 'react';
import {Animated} from 'react-native';
import {duracao} from '../theme/tokens';

/**
 * A piscada de conteúdo trocado: quando `chave` muda, a opacidade vai a 0 e volta. Cobre
 * também o instante em que as duas camadas dos focáveis novos aparecem juntas.
 */
export function usePisca(chave: string) {
  const opacidade = useRef(new Animated.Value(1)).current;

  // Antes de desenhar: o conteúdo novo não pode aparecer um quadro antes de apagar.
  useLayoutEffect(() => {
    opacidade.setValue(0);
    Animated.timing(opacidade, {
      toValue: 1,
      duration: duracao.pisca,
      useNativeDriver: true,
    }).start();
  }, [chave, opacidade]);

  return opacidade;
}
