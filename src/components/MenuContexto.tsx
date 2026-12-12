import React, {useEffect, useState} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {BotaoFoco} from './BotaoFoco';
import {useDeslize} from '../app/deslize';
import {ACAO_INICIAL, ACOES_CARTAO} from '../domain/catalogo';
import type {AcaoCartao} from '../domain/tipos';
import {cor, fonte, geo, tipo} from '../theme/tokens';

/** Id da ação no controle de foco. */
export const focoDaAcao = (id: AcaoCartao['id']): string => `acao:${id}`;

interface Props {
  /** Título da matéria de onde o menu foi aberto. */
  titulo: string;
  /** false: o menu está de saída. */
  aberto: boolean;
  onAcao: (acao: AcaoCartao) => void;
  /** A saída terminou: já pode desmontar. */
  onFechado: () => void;
}

/**
 * Menu de contexto do cartão (OK segurado): painel de 480 que entra pela direita, com o
 * título da matéria e as ações em coluna (`ACOES_CARTAO`). O Vega não tem componente
 * de menu de contexto: é um painel de `View` por cima do palco, e o foco fica preso nele com
 * `TVFocusGuideView` (`trapFocus*`). Só é montado aberto; o foco inicial é o Ler (`ACAO_INICIAL`),
 * e quem o leva até lá é o Início, quando o OK longo é solto. Até lá, com o OK ainda apertado,
 * o Ler já aparece com o desenho de foco. Fechar desliza de volta (`useDeslize`), já sem prender o
 * foco; o véu aparece e some junto.
 */
export function MenuContexto({titulo, aberto, onAcao, onFechado}: Props) {
  const entrada = useDeslize(aberto, onFechado);
  // Vira true no primeiro foco de verdade; daí em diante o desenho segue só o foco.
  const [focoChegou, setFocoChegou] = useState(false);

  useEffect(() => {
    // Reaberto durante a saída: o Ler volta a ser desenhado até o foco chegar.
    if (aberto) {
      setFocoChegou(false);
    }
  }, [aberto]);

  const translateX = entrada.interpolate({
    inputRange: [0, 1],
    outputRange: [geo.menuContexto.w, 0],
  });

  return (
    <View style={estilos.tela} pointerEvents="box-none">
      <Animated.View style={[estilos.veu, {opacity: entrada}]} />
      <Animated.View style={[estilos.painel, {transform: [{translateX}]}]}>
        <Text style={estilos.titulo} numberOfLines={4}>
          {titulo}
        </Text>
        <TVFocusGuideView
          trapFocusUp={aberto}
          trapFocusDown={aberto}
          trapFocusLeft={aberto}
          trapFocusRight={aberto}
          style={estilos.acoes}>
          {ACOES_CARTAO.map((a) => (
            <BotaoFoco
              key={a.id}
              foco={focoDaAcao(a.id)}
              icone={a.icone}
              rotulo={a.rotulo}
              destacado={a.id === ACAO_INICIAL && !focoChegou}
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
