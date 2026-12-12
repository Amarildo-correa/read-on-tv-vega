import {useEscalaPress} from './escalaPress';
import {useFocavel} from './foco';

/**
 * O que todo botão tem: o registro no controle de foco e o encolher do OK. `props` vai no
 * `Pressable`, e `estilo` na `Animated.View` de dentro dele.
 */
export function useBotao(
  id: string,
  escalaApertado: number,
  avisos: {onFocus?: () => void; onBlur?: () => void},
) {
  const foco = useFocavel(id);
  const press = useEscalaPress(escalaApertado);
  return {
    focado: foco.focado,
    estilo: press.estilo,
    props: {
      ref: foco.ref,
      onPressIn: press.apertar,
      onPressOut: press.soltar,
      onFocus: () => {
        foco.aoReceber();
        avisos.onFocus?.();
      },
      onBlur: () => {
        foco.aoPerder();
        avisos.onBlur?.();
      },
    },
  };
}
