import React from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {useDeslize} from '../app/deslize';
import {cor, geo} from '../theme/tokens';

interface Props {
  /** false: o painel está de saída. */
  aberto: boolean;
  /** A saída terminou: já pode desmontar. Tem de ser estável. */
  onFechado: () => void;
  children: React.ReactNode;
}

/**
 * Painel de 480 que entra pela direita, com véu atrás e o foco preso dentro. Não é um `Modal`:
 * o menu de contexto abre com o OK apertado, e o foco só pode sair do cartão na soltura. Só é montado aberto; fechar desliza de volta (`useDeslize`), já sem
 * prender o foco, e o véu aparece e some junto. Os filhos se posicionam numa área que vai da
 * margem dos botões até a borda direita.
 */
export function PainelLateral({aberto, onFechado, children}: Props) {
  const entrada = useDeslize(aberto, onFechado);
  const translateX = entrada.interpolate({
    inputRange: [0, 1],
    outputRange: [geo.menuContexto.w, 0],
  });

  return (
    <View style={estilos.tela} pointerEvents="box-none">
      <Animated.View style={[estilos.veu, {opacity: entrada}]} />
      <Animated.View style={[estilos.painel, {transform: [{translateX}]}]}>
        <TVFocusGuideView
          trapFocusUp={aberto}
          trapFocusDown={aberto}
          trapFocusLeft={aberto}
          trapFocusRight={aberto}
          style={estilos.area}>
          {children}
        </TVFocusGuideView>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: {...StyleSheet.absoluteFillObject},
  veu: {...StyleSheet.absoluteFillObject, backgroundColor: cor.veu},
  painel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: geo.menuContexto.w,
    backgroundColor: cor.painel,
  },
  area: {
    position: 'absolute',
    left: geo.menuContexto.w - geo.margemX - geo.menuContexto.item.w,
    right: 0,
    top: 0,
    bottom: 0,
  },
});
