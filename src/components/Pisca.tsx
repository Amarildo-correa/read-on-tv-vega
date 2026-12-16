import React from 'react';
import {Animated, StyleSheet} from 'react-native';
import {usePisca} from '../app/pisca';
import {cor} from '../theme/tokens';

/**
 * A piscada de troca de conteúdo: um retângulo na cor do fundo que cobre a área do pai e some
 * quando `chave` muda. Ponha-o por último no pai, por cima do que deve revelar (o pai precisa
 * de dimensão e estar sobre `cor.fundo`). Não pega toque nem foco.
 */
export function Pisca({chave}: {chave: string}) {
  const opacidade = usePisca(chave);
  return (
    <Animated.View
      pointerEvents="none"
      style={[estilos.cortina, {opacity: opacidade}]}
    />
  );
}

const estilos = StyleSheet.create({
  cortina: {...StyleSheet.absoluteFillObject, backgroundColor: cor.fundo},
});
