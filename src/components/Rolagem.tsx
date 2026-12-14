import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  TVFocusGuideView,
  useTVEventHandler,
} from '@amazon-devices/react-native-kepler';
import {Camadas} from './Camadas';
import {useFocavel} from '../app/foco';
import {cor, geo} from '../theme/tokens';

/** Valor de `eventKeyAction`: tecla apertada (também a repetição da tecla segurada). */
const APERTADA = 0;

/** O Vega entrega cada evento duas vezes: iguais dentro desta janela são um só. */
const DEDUPE_MS = 60;

interface Props {
  /** Id da barra no controle de foco. */
  foco: string;
  onFocus: () => void;
  /** O conteúdo passou a caber, ou deixou de caber: só sem caber há barra para focar. */
  onRolavel: (rolavel: boolean) => void;
  estilo?: StyleProp<ViewStyle>;
  conteudo?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Página que rola, com barra própria, como a da web: só o polegar, sobre fundo transparente,
 * do tamanho da parte visível. A barra é o único focável: em foco fica amarela, prende ↑ e ↓
 * e rola a página por código. O conteúdo não tem foco (no Vega o direcional não rola texto, só
 * leva o foco ao próximo focável). A barra do Vega (`showsVerticalScrollIndicator`) não
 * aparece. Sem sobra, não há barra.
 */
export function Rolagem({
  foco,
  onFocus,
  onRolavel,
  estilo,
  conteudo,
  children,
}: Props) {
  const rolagem = useRef<ScrollView>(null);
  const y = useRef(new Animated.Value(0)).current;
  const [visivel, setVisivel] = useState(0);
  const [total, setTotal] = useState(0);
  const sobra = Math.max(0, total - visivel);
  // O conteúdo rola até a borda da tela; a barra fica na área segura.
  const trilho = Math.max(0, visivel - geo.margemY * 2);
  const polegar =
    sobra > 0 ? Math.max(geo.rolagem.minimo, (trilho * visivel) / total) : 0;
  const translateY = y.interpolate({
    inputRange: [0, Math.max(sobra, 1)],
    outputRange: [0, trilho - polegar],
    extrapolate: 'clamp',
  });

  // Lidos pelo evento de tecla, fora do React.
  const focada = useRef(false);
  const alvo = useRef(0);
  const ultima = useRef({tipo: '', quando: 0});
  const sobraAtual = useRef(sobra);
  sobraAtual.current = sobra;

  const avisos = useRef({onFocus, onRolavel});
  avisos.current = {onFocus, onRolavel};
  const aoFocar = useCallback(() => {
    focada.current = true;
    avisos.current.onFocus();
  }, []);
  const aoSair = useCallback(() => {
    focada.current = false;
  }, []);

  const rolavel = sobra > 0;
  useEffect(() => avisos.current.onRolavel(rolavel), [rolavel]);

  const aoEvento = useCallback(
    (evt: {eventType: string; eventKeyAction?: number}) => {
      const sentido =
        evt.eventType === 'down' ? 1 : evt.eventType === 'up' ? -1 : 0;
      if (!focada.current || !sentido || evt.eventKeyAction !== APERTADA) {
        return;
      }
      const agora = Date.now();
      if (
        evt.eventType === ultima.current.tipo &&
        agora - ultima.current.quando < DEDUPE_MS
      ) {
        return;
      }
      ultima.current = {tipo: evt.eventType, quando: agora};
      alvo.current = Math.min(
        sobraAtual.current,
        Math.max(0, alvo.current + sentido * geo.rolagem.passo),
      );
      rolagem.current?.scrollTo({y: alvo.current, animated: true});
    },
    [],
  );
  useTVEventHandler(aoEvento);

  return (
    <View style={estilo}>
      <Animated.ScrollView
        ref={rolagem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={conteudo}
        scrollEventThrottle={16}
        onLayout={(e) => setVisivel(e.nativeEvent.layout.height)}
        onContentSizeChange={(_, altura) => setTotal(altura)}
        onScroll={Animated.event([{nativeEvent: {contentOffset: {y}}}], {
          useNativeDriver: true,
        })}>
        {children}
      </Animated.ScrollView>
      {rolavel && (
        <Barra
          foco={foco}
          altura={polegar}
          translateY={translateY}
          onFocus={aoFocar}
          onBlur={aoSair}
        />
      )}
    </View>
  );
}

interface PropsBarra {
  foco: string;
  altura: number;
  translateY: Animated.AnimatedInterpolation<number>;
  onFocus: () => void;
  onBlur: () => void;
}

/**
 * A barra em componente próprio: `useFocavel` registra o focável na montagem, e a barra só
 * monta quando a página não cabe. Prende ↑ e ↓; ← sai para a lista.
 */
function Barra({foco, altura, translateY, onFocus, onBlur}: PropsBarra) {
  const barra = useFocavel(foco, {onFocus, onBlur});
  return (
    <TVFocusGuideView trapFocusUp trapFocusDown style={estilos.trilho}>
      <Pressable
        ref={barra.ref}
        style={estilos.alvo}
        aria-label="Barra de rolagem">
        <Animated.View
          style={[
            estilos.polegar,
            {height: altura, transform: [{translateY}]},
          ]}>
          <Camadas
            destaque={barra.destaque}
            repouso={barra.repouso}
            estilo={StyleSheet.absoluteFill}
            desenhar={(emFoco) => (
              <View
                style={[
                  estilos.cor,
                  {backgroundColor: emFoco ? cor.foco : cor.cinzaEscuro},
                ]}
              />
            )}
          />
        </Animated.View>
      </Pressable>
    </TVFocusGuideView>
  );
}

const estilos = StyleSheet.create({
  /** Faixa da barra, transparente: só o polegar aparece. */
  trilho: {
    position: 'absolute',
    right: 0,
    top: geo.margemY,
    bottom: geo.margemY,
    width: geo.rolagem.barra,
  },
  alvo: {flex: 1},
  polegar: {width: geo.rolagem.barra},
  cor: {flex: 1},
});
