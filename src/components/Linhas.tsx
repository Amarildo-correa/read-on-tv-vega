import React, {useState} from 'react';
import {StyleSheet} from 'react-native';
import {Carousel, type CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import type {criarAdaptador} from '../app/adaptador';
import type {Linha} from '../domain/tipos';
import {duracao, geo, linhas} from '../theme/tokens';

/** O Carousel vertical só rola: sem escala no foco nem no OK (quem encolhe é o cartão). */
const ESTILO_LINHAS = {
  itemPadding: 0,
  selectedItemScaleFactor: 1,
  pressedItemScaleFactor: 1,
};

const ANIMACAO_LINHAS = {itemScrollDuration: duracao.passoLinha};

interface Props {
  uniqueId: string;
  dataAdapter: ReturnType<typeof criarAdaptador<Linha>>;
  renderItem: (info: CarouselRenderInfo<Linha>) => React.ReactElement;
  /** Linha em que a lista nasce. */
  inicial: number;
}

/** Lista vertical de trilhos. */
export function Linhas({uniqueId, dataAdapter, renderItem, inicial}: Props) {
  // Só na montagem: depois, quem move a lista é o Carousel. Mudar a prop desloca os cartões.
  const [inicio] = useState(inicial);
  return (
    <Carousel<Linha>
      uniqueId={uniqueId}
      dataAdapter={dataAdapter}
      renderItem={renderItem}
      orientation="vertical"
      containerStyle={estilos.carousel}
      initialStartIndex={inicio}
      renderedItemsCount={linhas.renderizadas}
      numOffsetItems={linhas.deslocadas}
      selectionStrategy="anchored"
      itemStyle={ESTILO_LINHAS}
      animationDuration={ANIMACAO_LINHAS}
    />
  );
}

const estilos = StyleSheet.create({
  carousel: {width: '100%', height: geo.tela.h - geo.focoY},
});
