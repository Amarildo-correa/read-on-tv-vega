import {useEscalaPress} from './escalaPress';
import {useFocavel} from './foco';

/**
 * O que todo botão tem: o registro do foco e o encolher do OK. `props` vai no `Pressable`,
 * `estilo` na `Animated.View` de dentro dele, e `destaque`/`repouso` nas duas camadas.
 */
export function useBotao(
  id: string,
  escalaApertado: number,
  avisos: Parameters<typeof useFocavel>[1],
) {
  const foco = useFocavel(id, avisos);
  const press = useEscalaPress(escalaApertado);
  return {
    estilo: press.estilo,
    destaque: foco.destaque,
    repouso: foco.repouso,
    props: {
      ref: foco.ref,
      onPressIn: press.apertar,
      onPressOut: press.soltar,
    },
  };
}
