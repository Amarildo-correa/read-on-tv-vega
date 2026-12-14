import React from 'react';
import {StyleSheet, View} from 'react-native';
import {cor, geo} from '../theme/tokens';

/** Um texto com o traço de foco por baixo, da largura dele. Sem foco, o traço só ocupa o lugar. */
export function Sublinhado({
  emFoco,
  children,
}: {
  emFoco: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={estilos.caixa}>
      {children}
      <View
        style={[
          estilos.traco,
          {backgroundColor: emFoco ? cor.foco : 'transparent'},
        ]}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {alignSelf: 'flex-start'},
  traco: {height: geo.traco},
});
