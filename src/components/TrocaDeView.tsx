import React, {useCallback, useLayoutEffect, useRef} from 'react';
import {Animated, StyleSheet} from 'react-native';
import {useFocusEffect} from '@amazon-devices/react-navigation__native';
import {cor, duracao} from '../theme/tokens';

interface Props {
  /** View mostrada dentro da mesma tela (destino da coluna): ao mudar, revela de novo. */
  chave?: string;
}

/**
 * A troca de view do app: uma cortina na cor do fundo cobre a view nova e some, revelando o
 * conteúdo. Vale para qualquer troca, de ida ou de volta. Só a opacidade de um retângulo
 * liso muda, o que é bem mais barato que animar as telas. Vai por cima do que deve revelar.
 */
export function TrocaDeView({chave}: Props) {
  const opacidade = useRef(new Animated.Value(1)).current;

  const revelar = useCallback(() => {
    opacidade.setValue(1);
    Animated.timing(opacidade, {
      toValue: 0,
      duration: duracao.cortina,
      useNativeDriver: true,
    }).start();
  }, [opacidade]);

  // Antes de desenhar: a view nova não pode aparecer um quadro sem a cortina.
  useLayoutEffect(revelar, [chave, revelar]);

  // A tela coberta por outra já fica com a cortina fechada: ao reaparecer, o conteúdo não
  // surge antes dela.
  useFocusEffect(
    useCallback(() => {
      revelar();
      return () => opacidade.setValue(1);
    }, [revelar, opacidade]),
  );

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
