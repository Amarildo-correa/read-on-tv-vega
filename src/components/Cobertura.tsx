import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {cor} from '../theme/tokens';

interface Props {
  /** O que está por baixo: muda a cada conteúdo novo. */
  chave: string;
  /** false enquanto o conteúdo não existe; quem usa não o monta nesse tempo. */
  pronto: boolean;
  /** O esqueleto, na forma do que vem. */
  children: React.ReactNode;
}

/**
 * O esqueleto de uma área, por cima dela: fica enquanto o conteúdo não existe e só sai depois de
 * o novo ser desenhado (dois quadros), o que esconde o instante em que as duas camadas dos
 * focáveis aparecem juntas. Estático e sem foco. Ponha-o por último no pai.
 */
export function Cobertura({chave, pronto, children}: Props) {
  const [revelada, setRevelada] = useState<string | null>(null);

  useEffect(() => {
    if (!pronto) {
      setRevelada(null);
      return;
    }
    let quadro = requestAnimationFrame(() => {
      quadro = requestAnimationFrame(() => setRevelada(chave));
    });
    return () => cancelAnimationFrame(quadro);
  }, [chave, pronto]);

  if (pronto && revelada === chave) {
    return null;
  }
  return (
    <View
      testID="esqueleto"
      pointerEvents="none"
      aria-hidden
      style={estilos.cobertura}>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  cobertura: {...StyleSheet.absoluteFillObject, backgroundColor: cor.fundo},
});
