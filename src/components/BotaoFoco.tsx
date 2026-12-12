import React from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {Icone} from './Icone';
import {useEscalaPress} from '../app/escalaPress';
import {useFocavel} from '../app/foco';
import type {NomeIcone} from '../domain/tipos';
import {cor, escala, fonte, geo, tipo} from '../theme/tokens';

/** Regra única de cor por estado: foco `foco`; ativo `tinta`; repouso `repouso`. */
export const corDoEstado = (focado: boolean, ativo: boolean): string =>
  focado ? cor.foco : ativo ? cor.tinta : cor.repouso;

interface Props {
  icone: NomeIcone;
  rotulo: string;
  /** Destino atual / ativado: ícone sólido e cor `tinta`. */
  ativo?: boolean;
  /** Zona em foco (ex.: coluna aberta): cor `tinta` sem trocar para o ícone sólido. */
  claro?: boolean;
  /** Mostra o rótulo (a coluna aberta, o menu de contexto, os botões de tela). */
  comRotulo?: boolean;
  /** Desenha o estado de foco antes de o foco chegar (a ação inicial do menu de contexto). */
  destacado?: boolean;
  hasTVPreferredFocus?: boolean;
  /** Id no controle de foco da tela, para receber o foco por código. */
  foco: string;
  onPress?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  testID?: string;
}

/**
 * Botão da coluna de navegação, do menu de contexto, das telas de destino e do Voltar:
 * ícone + rótulo + traço de foco. O OK encolhe o botão ao apertar e ele volta ao soltar
 * (a ação roda no `onPress`, ao soltar).
 */
export function BotaoFoco({
  icone,
  rotulo,
  ativo = false,
  claro = false,
  comRotulo = true,
  destacado = false,
  hasTVPreferredFocus,
  foco,
  onPress,
  onFocus,
  onBlur,
  testID,
}: Props) {
  const focavel = useFocavel(foco);
  const press = useEscalaPress(escala.pressBotao);
  const emFoco = focavel.focado || destacado;
  const corAtual = corDoEstado(emFoco, ativo || claro);

  return (
    <Pressable
      ref={focavel.ref}
      role="button"
      aria-label={rotulo}
      testID={testID}
      hasTVPreferredFocus={hasTVPreferredFocus}
      onPress={onPress}
      onPressIn={press.apertar}
      onPressOut={press.soltar}
      onFocus={() => {
        focavel.aoReceber();
        onFocus?.();
      }}
      onBlur={() => {
        focavel.aoPerder();
        onBlur?.();
      }}>
      <Animated.View
        style={[
          estilos.item,
          comRotulo ? estilos.comRotulo : estilos.soIcone,
          press.estilo,
        ]}>
        <Icone
          nome={icone}
          tamanho={geo.navItem.icone}
          cor={corAtual}
          solido={ativo || emFoco}
        />
        {comRotulo ? (
          <Text style={[estilos.rotulo, {color: corAtual}]} numberOfLines={1}>
            {rotulo}
          </Text>
        ) : null}
        <View
          style={[
            estilos.traco,
            {
              backgroundColor: emFoco
                ? cor.foco
                : ativo
                ? cor.tinta
                : 'transparent',
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  item: {
    height: geo.navItem.h,
    paddingHorizontal: geo.navItem.padding,
    flexDirection: 'row',
    alignItems: 'center',
  },
  comRotulo: {minWidth: geo.navItem.w},
  soIcone: {width: geo.navItem.h},
  rotulo: {
    ...tipo.nav,
    fontFamily: fonte.semi,
    marginLeft: geo.navItem.vaoIcone,
    includeFontPadding: false,
  },
  traco: {
    position: 'absolute',
    left: geo.navItem.padding,
    right: geo.navItem.padding,
    bottom: geo.navItem.vao / 2,
    height: geo.traco,
  },
});
