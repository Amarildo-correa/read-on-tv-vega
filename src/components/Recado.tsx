import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, Text} from 'react-native';
import {cor, duracao, fonte, geo, tipo} from '../theme/tokens';

interface Props {
  /** Texto do recado; '' esconde. */
  texto: string;
}

/**
 * Recado: faixa clara no canto inferior direito, dentro da área segura. Aparece e some com
 * opacidade em 200 ms; o tempo na tela fica com quem o mostra.
 */
export function Recado({texto}: Props) {
  const opacidade = useRef(new Animated.Value(0)).current;
  const ultimo = useRef(texto);
  if (texto !== '') {
    ultimo.current = texto;
  }

  useEffect(() => {
    Animated.timing(opacidade, {
      toValue: texto !== '' ? 1 : 0,
      duration: duracao.recado,
      useNativeDriver: true,
    }).start();
  }, [texto, opacidade]);

  return (
    <Animated.View pointerEvents="none" style={[estilos.faixa, {opacity: opacidade}]}>
      <Text style={estilos.texto}>{ultimo.current}</Text>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  faixa: {
    position: 'absolute',
    right: geo.recado.margem,
    bottom: geo.margemY,
    paddingHorizontal: geo.recado.padX,
    paddingVertical: geo.recado.padY,
    backgroundColor: cor.tinta,
  },
  texto: {...tipo.recado, fontFamily: fonte.semi, color: cor.fundo, includeFontPadding: false},
});
