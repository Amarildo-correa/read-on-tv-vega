import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {Carousel, type CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import {Cartao} from './Cartao';
import type {CartaoVisao, Linha} from '../domain/tipos';
import {duracao, escala, geo, trilho} from '../theme/tokens';

const ESTILO_CARTOES = {
  itemPadding: geo.vao,
  selectedItemScaleFactor: 1,
  pressedItemScaleFactor: escala.press,
};

const ANIMACAO_CARTOES = {
  itemScrollDuration: duracao.passoCartao,
  itemPressedDuration: duracao.pressAperta / 1000,
};

interface Props {
  linha: Linha;
  /** Posição da linha na lista. */
  indice: number;
  /** Cartão em que a linha estava da última vez (memória de posição). */
  colunaInicial: (linhaId: string) => number;
  onAbrir: (item: CartaoVisao) => void;
  onFocar: (
    item: CartaoVisao,
    linha: number,
    linhaId: string,
    coluna: number,
  ) => void;
}

/**
 * Trilho horizontal de cartões: o `Carousel` do Vega cuida da virtualização, do foco por
 * D-pad, do deslize (`itemScrollDuration` = um passo por 200 ms com a tecla segurada) e do
 * encolher do OK (`pressedItemScaleFactor` 0,96). O cartão em foco fica fixo na borda do
 * trilho (`anchored`) e quem desliza são os outros.
 */
function TrilhoBase({linha, indice, colunaInicial, onAbrir, onFocar}: Props) {
  const {id, itens} = linha;
  // Relida só quando a view é reciclada para outra linha; depois, quem manda é o Carousel.
  const inicial = useMemo(() => colunaInicial(id), [colunaInicial, id]);

  const aoFocar = useCallback(
    (item: CartaoVisao, coluna: number) => onFocar(item, indice, id, coluna),
    [onFocar, indice, id],
  );

  const dataAdapter = useMemo(
    () => ({
      getItem: (i: number) =>
        i >= 0 && i < itens.length ? itens[i] : undefined,
      getItemCount: () => itens.length,
      getItemKey: (info: CarouselRenderInfo<CartaoVisao>) => info.item.id,
      notifyDataError: () => false,
    }),
    [itens],
  );

  const renderItem = useCallback(
    ({item, index}: CarouselRenderInfo<CartaoVisao>) => (
      <Cartao item={item} indice={index} onPress={onAbrir} onFocar={aoFocar} />
    ),
    [onAbrir, aoFocar],
  );

  return (
    <TVFocusGuideView trapFocusRight style={estilos.linha}>
      <Carousel<CartaoVisao>
        uniqueId={id}
        dataAdapter={dataAdapter}
        renderItem={renderItem}
        orientation="horizontal"
        containerStyle={estilos.carousel}
        initialStartIndex={inicial}
        renderedItemsCount={trilho.renderizados}
        numOffsetItems={trilho.deslocados}
        selectionStrategy="anchored"
        itemStyle={ESTILO_CARTOES}
        animationDuration={ANIMACAO_CARTOES}
      />
    </TVFocusGuideView>
  );
}

export const Trilho = memo(TrilhoBase);

const estilos = StyleSheet.create({
  /** Altura da linha = cartão + espaço até a próxima. */
  linha: {height: geo.passoY},
  carousel: {width: '100%', height: geo.alturaCartao},
});
