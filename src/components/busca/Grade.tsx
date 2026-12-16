import React, {memo} from 'react';
import {View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {Tecla} from './Tecla';
import {estilos} from './estilos';
import {
  grade,
  VARIANTES,
  type Modo,
  type Tecla as TeclaDados,
} from '../../domain/busca';

interface Props {
  modo: Modo;
  /** Tag da 1ª casa da faixa de variantes. */
  acima?: number;
  onTecla: (tecla: TeclaDados) => void;
  onFocar: (tecla: TeclaDados) => void;
  onSair: () => void;
}

/**
 * As teclas em linhas. Só redesenha quando o modo troca (letras ↔ números), nunca ao digitar.
 * O guia prende o foco dentro do teclado nos quatro lados: quem sai por uma borda é a
 * navegação por código (`app/buscaFoco.ts`), para cair onde o mapa de saídas manda e não
 * onde a geometria do Vega adivinha. Dentro dele, o foco cartesiano do Vega segue valendo.
 */
export const Grade = memo(function GradeBusca({
  modo,
  acima,
  onTecla,
  onFocar,
  onSair,
}: Props) {
  return (
    <TVFocusGuideView
      trapFocusUp
      trapFocusDown
      trapFocusLeft
      trapFocusRight
      role="group"
      aria-label="Teclado">
      {grade(modo).map((linha, l) => (
        <View key={l} style={estilos.linha}>
          {linha.map((tecla, c) =>
            tecla ? (
              <Tecla
                key={tecla.id}
                tecla={tecla}
                onTecla={onTecla}
                onFocar={onFocar}
                onSair={onSair}
                acima={
                  modo === 'letras' &&
                  tecla.acao.tipo === 'char' &&
                  VARIANTES[tecla.acao.valor]
                    ? acima
                    : undefined
                }
              />
            ) : (
              <View key={`v${c}`} style={estilos.vazio} />
            ),
          )}
        </View>
      ))}
    </TVFocusGuideView>
  );
});
