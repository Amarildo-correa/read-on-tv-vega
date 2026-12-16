import React, {useCallback, useLayoutEffect, useRef} from 'react';
import {Animated, StyleSheet} from 'react-native';
import {useFocusEffect} from '@amazon-devices/react-navigation__native';
import {cor, duracao} from '../theme/tokens';

/**
 * A troca de rota do app (Início ↔ Matéria; a de destino da coluna e a de aba são `usePisca`): uma cortina na cor do fundo cobre a view nova e some, revelando o
 * conteúdo. Vale de ida e de volta. Só a opacidade de um retângulo
 * liso muda, o que é bem mais barato que animar as telas. Vai por cima do que deve revelar.
 */
export function TrocaDeView() {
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
  useLayoutEffect(revelar, [revelar]);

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
