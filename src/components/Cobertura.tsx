import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {cor, duracao} from '../theme/tokens';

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
 *
 * O esqueleto só aparece se a cobertura durar mais de `duracao.esqueleto`, contado do começo da
 * cobertura (não zera a cada toque nem quando a escolha assenta): um toque curto é só a cor do
 * fundo, a "piscada seca"; tecla segurada, rede ou montagem pesada mostram o esqueleto, que
 * monta uma vez e fica até o conteúdo ser desenhado.
 */
export function Cobertura({chave, pronto, children}: Props) {
  const [revelada, setRevelada] = useState<string | null>(null);
  const [mostrando, setMostrando] = useState(false);
  const coberta = !(pronto && revelada === chave);

  useEffect(() => {
    if (!coberta) {
      setMostrando(false);
      return;
    }
    const espera = setTimeout(() => setMostrando(true), duracao.esqueleto);
    return () => clearTimeout(espera);
  }, [coberta]);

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

  if (!coberta) {
    return null;
  }
  return (
    <View
      testID="esqueleto"
      pointerEvents="none"
      aria-hidden
      style={estilos.cobertura}>
      {mostrando ? children : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  cobertura: {...StyleSheet.absoluteFillObject, backgroundColor: cor.fundo},
});
