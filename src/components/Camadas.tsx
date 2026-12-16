import React from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface Props {
  destaque: React.Ref<View>;
  repouso: React.Ref<View>;
  /** Vale para as duas camadas. */
  estilo?: StyleProp<ViewStyle>;
  desenhar: (emFoco: boolean) => React.ReactNode;
}

/**
 * As duas aparências de um focável, sobrepostas: o módulo nativo mostra uma ou outra conforme
 * o foco, sem o React redesenhar nada. A de repouso dá o tamanho.
 *
 * Sem `opacity` no estilo: ela anularia a do nativo. Antes de ele assumir, as duas aparecem, o
 * que a splash e o esqueleto (`Cobertura`) escondem.
 */
export function Camadas({destaque, repouso, estilo, desenhar}: Props) {
  return (
    <>
      <View ref={repouso} collapsable={false} style={estilo}>
        {desenhar(false)}
      </View>
      <View
        ref={destaque}
        collapsable={false}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, estilo]}
        importantForAccessibility="no-hide-descendants">
        {desenhar(true)}
      </View>
    </>
  );
}
