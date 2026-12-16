import {useLayoutEffect, useRef} from 'react';
import {Animated} from 'react-native';
import {duracao} from '../theme/tokens';

/**
 * A piscada de conteúdo trocado: quando `chave` muda, a opacidade vai a 0 e volta. Cobre
 * também o instante em que as duas camadas dos focáveis novos aparecem juntas. É a única
 * animação de troca de conteúdo do app (itens da coluna, abas e ajustes): `chave` é só o que
 * decide quando ela roda.
 *
 * O fade-in só começa depois de a view nova ser desenhada (dois quadros): numa tela pesada
 * (Início, Busca) o primeiro quadro demora mais que a própria piscada, e começar já na
 * montagem a gastaria sem que ninguém a visse.
 */
export function usePisca(chave: string) {
  const opacidade = useRef(new Animated.Value(1)).current;

  // Antes de desenhar: o conteúdo novo não pode aparecer um quadro antes de apagar.
  useLayoutEffect(() => {
    opacidade.setValue(0);
    let animacao: Animated.CompositeAnimation | null = null;
    let quadro = requestAnimationFrame(() => {
      quadro = requestAnimationFrame(() => {
        animacao = Animated.timing(opacidade, {
          toValue: 1,
          duration: duracao.pisca,
          useNativeDriver: true,
        });
        animacao.start();
      });
    });
    return () => {
      cancelAnimationFrame(quadro);
      animacao?.stop();
    };
  }, [chave, opacidade]);

  return opacidade;
}
