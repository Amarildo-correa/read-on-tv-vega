import React, {memo} from 'react';
import {Text, View} from 'react-native';
import {estilos} from './estilos';
import {useLido, type Valor} from '../../app/entrada';
import {descreverTexto} from '../../domain/busca';

/** O texto digitado, no tamanho de título, no topo; é o que muda a cada tecla. */
export const Visor = memo(function VisorBusca({
  entrada,
}: {
  entrada: Valor<string>;
}) {
  const texto = useLido(entrada);
  return (
    <View
      accessible
      aria-label={descreverTexto(texto)}
      aria-live="polite"
      accessibilityHint="Mostra o que você digitou no teclado."
      style={estilos.visor}
      testID="busca-texto">
      <Text
        style={[estilos.texto, texto === '' ? estilos.dica : null]}
        numberOfLines={1}
        ellipsizeMode="head">
        {texto === '' ? 'Pesquisar' : texto}
      </Text>
    </View>
  );
});
