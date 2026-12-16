import {useLayoutEffect, useRef} from 'react';
import {Animated} from 'react-native';
import {duracao} from '../theme/tokens';

/**
 * A piscada de conteúdo trocado: a opacidade de uma cortina, que cobre (1) quando `chave` muda e
 * some (0). É a única animação de troca de conteúdo do app (itens da coluna, abas e ajustes):
 * `chave` só decide quando ela roda, e `components/Pisca` é a cortina que usa isto. Cobre também
 * o instante em que as duas camadas dos focáveis novos aparecem juntas.
 *
 * Só a opacidade de um retângulo liso muda, sem camada para o conteúdo todo. E o fade só começa
 * depois de a view nova ser desenhada (dois quadros): numa tela pesada (Início, Busca) o
 * primeiro quadro demora mais que a própria piscada, e começar já na montagem a gastaria sem
 * que ninguém a visse.
 */
export function usePisca(chave: string) {
  const opacidade = useRef(new Animated.Value(1)).current;

  // Antes de desenhar: o conteúdo novo não pode aparecer um quadro sem a cortina.
  useLayoutEffect(() => {
    opacidade.setValue(1);
    let animacao: Animated.CompositeAnimation | null = null;
    let quadro = requestAnimationFrame(() => {
      quadro = requestAnimationFrame(() => {
        animacao = Animated.timing(opacidade, {
          toValue: 0,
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
