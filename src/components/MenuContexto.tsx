import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {BotaoFoco} from './BotaoFoco';
import {ACOES_CARTAO} from '../domain/catalogo';
import type {AcaoCartao} from '../domain/tipos';
import {cor, duracao, fonte, geo, tipo} from '../theme/tokens';

/** Id da ação no controle de foco. */
export const focoDaAcao = (id: AcaoCartao['id']): string => `acao:${id}`;

interface Props {
  /** Título da matéria de onde o menu foi aberto. */
  titulo: string;
  onAcao: (acao: AcaoCartao) => void;
}

/**
 * Menu de contexto do cartão (OK segurado): painel de 480 que entra pela direita, com o
 * título da matéria e as ações em coluna (Ler, Salvar, Ocultar). O Vega não tem componente
 * de menu de contexto: é um painel de `View` por cima do palco, e o foco fica preso nele com
 * `TVFocusGuideView` (`trapFocus*`). Só é montado aberto; o foco inicial é a 1ª ação (Ler),
 * e quem o leva até lá é o Início, quando o OK longo é solto. Até lá, com o OK ainda apertado,
 * o Ler já aparece com o desenho de foco.
 */
export function MenuContexto({titulo, onAcao}: Props) {
  const entrada = useRef(new Animated.Value(geo.menuContexto.w)).current;
  // Vira true no primeiro foco de verdade; daí em diante o desenho segue só o foco.
  const [focoChegou, setFocoChegou] = useState(false);

  useEffect(() => {
    Animated.timing(entrada, {
      toValue: 0,
      duration: duracao.coluna,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [entrada]);

  return (
    <View style={estilos.tela} pointerEvents="box-none">
      <View style={estilos.veu} />
      <Animated.View
        style={[estilos.painel, {transform: [{translateX: entrada}]}]}>
        <Text style={estilos.titulo} numberOfLines={4}>
          {titulo}
        </Text>
        <TVFocusGuideView
          trapFocusUp
          trapFocusDown
          trapFocusLeft
          trapFocusRight
          style={estilos.acoes}>
          {ACOES_CARTAO.map((a, i) => (
            <BotaoFoco
              key={a.id}
              foco={focoDaAcao(a.id)}
              icone={a.icone}
              rotulo={a.rotulo}
              destacado={i === 0 && !focoChegou}
              onFocus={() => setFocoChegou(true)}
              onPress={() => onAcao(a)}
              testID={`acao-${a.id}`}
            />
          ))}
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
  titulo: {
    ...tipo.menuTitulo,
    fontFamily: fonte.semi,
    color: cor.tinta,
    position: 'absolute',
    left:
      geo.navItem.padding +
      geo.menuContexto.w -
      geo.margemX -
      geo.menuContexto.item.w,
    top: geo.focoY,
    width: geo.menuContexto.item.w + geo.navItem.padding,
    includeFontPadding: false,
  },
  acoes: {
    position: 'absolute',
    left: geo.menuContexto.w - geo.margemX - geo.menuContexto.item.w,
    top: geo.menuContexto.topo,
  },
});
