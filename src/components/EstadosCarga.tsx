import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {BotaoFoco} from './BotaoFoco';
import {cor, fonte, geo, tipo} from '../theme/tokens';

/** Id do botão da tela de erro no controle de foco. */
export const FOCO_TENTAR = 'botao:tentar';

export function Erro({
  motivo,
  onTentar,
}: {
  motivo: string;
  onTentar: () => void;
}) {
  return (
    <View style={estilos.erro}>
      <Text style={estilos.erroTexto}>
        {`Não foi possível carregar a Agência Brasil (${motivo}).`}
      </Text>
      <BotaoFoco
        icone="ler"
        rotulo="Tentar de novo"
        foco={FOCO_TENTAR}
        onPress={onTentar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  erro: {paddingTop: geo.margemY},
  erroTexto: {
    ...tipo.erro,
    fontFamily: fonte.media,
    color: cor.suave,
    marginBottom: geo.margemY,
    includeFontPadding: false,
  },
});
