import React, {useCallback, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Icone} from './Icone';
import {useFocavel} from '../app/foco';
import type {NomeIcone} from '../domain/tipos';
import {cor, duracao, escala, fonte, geo, tipo} from '../theme/tokens';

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
  hasTVPreferredFocus,
  foco,
  onPress,
  onFocus,
  onBlur,
  testID,
}: Props) {
  const [focado, setFocado] = useState(false);
  const focavel = useFocavel(foco);
  const escalaAnim = useRef(new Animated.Value(1)).current;

  const animar = useCallback(
    (para: number, ms: number) =>
      Animated.timing(escalaAnim, {
        toValue: para,
        duration: ms,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(),
    [escalaAnim],
  );

  const corAtual = corDoEstado(focado, ativo || claro);

  return (
    <Pressable
      ref={focavel.ref}
      role="button"
      aria-label={rotulo}
      testID={testID}
      hasTVPreferredFocus={hasTVPreferredFocus}
      onPress={onPress}
      onPressIn={() => animar(escala.pressBotao, duracao.pressAperta)}
      onPressOut={() => animar(1, duracao.pressSolta)}
      onFocus={() => {
        setFocado(true);
        focavel.aoReceber();
        onFocus?.();
      }}
      onBlur={() => {
        setFocado(false);
        focavel.aoPerder();
        onBlur?.();
      }}>
      <Animated.View
        style={[
          estilos.item,
          comRotulo ? estilos.comRotulo : estilos.soIcone,
          {transform: [{scale: escalaAnim}]},
        ]}>
        <Icone
          nome={icone}
          tamanho={geo.navItem.icone}
          cor={corAtual}
          solido={ativo || focado}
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
              backgroundColor: focado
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
