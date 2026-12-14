import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {BotaoFoco} from './BotaoFoco';
import type {Tela} from '../domain/tipos';
import {cor, fonte, geo, tipo} from '../theme/tokens';

/** Id do botão no controle de foco. */
export const focoDoBotao = (id: string): string => `botao:${id}`;

interface Props {
  tela: Tela;
  /** OK num botão: mostra o recado dele. */
  onAviso: (texto: string) => void;
  /** Um botão da tela recebeu o foco. */
  onFocar?: () => void;
}

/** Tela de um destino da coluna: título e botões em coluna (↑/↓ escolhem, OK aciona). */
export function TelaDestino({tela, onAviso, onFocar}: Props) {
  return (
    <View style={estilos.tela}>
      <Text style={estilos.titulo}>{tela.titulo}</Text>
      <View style={estilos.botoes}>
        {tela.botoes?.map((b) => (
          <BotaoFoco
            key={b.id}
            foco={focoDoBotao(b.id)}
            icone={b.icone}
            rotulo={b.rotulo}
            onFocus={onFocar}
            onPress={() => onAviso(b.aviso)}
            testID={`botao-${b.id}`}
          />
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: {flex: 1},
  titulo: {
    ...tipo.telaTitulo,
    fontFamily: fonte.negrito,
    color: cor.tinta,
    position: 'absolute',
    left: geo.tela_destino.tituloX,
    top: geo.margemY,
    includeFontPadding: false,
  },
  botoes: {
    position: 'absolute',
    left: 0,
    top: geo.focoY,
    rowGap: geo.tela_destino.passo - geo.navItem.h,
  },
});
