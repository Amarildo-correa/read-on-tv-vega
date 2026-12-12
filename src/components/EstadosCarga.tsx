import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {BotaoFoco} from './BotaoFoco';
import {cor, fonte, geo, tipo} from '../theme/tokens';

/** Id do botão da tela de erro no controle de foco. */
export const FOCO_TENTAR = 'botao:tentar';

/** Esqueleto do Início: quadros neutros no lugar das fotos, até o RSS chegar. */
export function Esqueleto() {
  return (
    <View style={estilos.esqueleto}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={estilos.esqueletoCartao} />
      ))}
    </View>
  );
}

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
  esqueleto: {flexDirection: 'row'},
  esqueletoCartao: {
    width: geo.foto.w,
    height: geo.foto.h,
    marginTop: geo.faixaTexto,
    marginRight: geo.vao + geo.bordaFoco * 2,
    backgroundColor: cor.neutro,
  },
  erro: {paddingTop: geo.margemY},
  erroTexto: {
    ...tipo.erro,
    fontFamily: fonte.media,
    color: cor.suave,
    marginBottom: geo.margemY,
    includeFontPadding: false,
  },
});
