import React, {memo, useState} from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocavel} from '../app/foco';
import type {CartaoVisao} from '../domain/tipos';
import {cor, fonte, geo, tipo} from '../theme/tokens';

interface Props {
  item: CartaoVisao;
  /** Posição no trilho. */
  indice: number;
  onPress: (item: CartaoVisao) => void;
  onFocar: (item: CartaoVisao, indice: number) => void;
}

/** Id do cartão no controle de foco. */
export const focoDoCartao = (id: string): string => `cartao:${id}`;

/**
 * Cartão da matéria: título (até 2 linhas) e linha de apoio sobre a foto 2:1. Em foco, o
 * título muda de cor e a moldura de 6 px envolve a foto (mudança física, não só de cor).
 * O encolher do OK (0,96) vem do próprio Carousel (`pressedItemScaleFactor`).
 */
function CartaoBase({item, indice, onPress, onFocar}: Props) {
  const [focado, setFocado] = useState(false);
  const foco = useFocavel(focoDoCartao(item.id));

  return (
    <Pressable
      ref={foco.ref}
      role="button"
      aria-label={item.titulo}
      style={estilos.cartao}
      onPress={() => onPress(item)}
      onFocus={() => {
        setFocado(true);
        foco.aoReceber();
        onFocar(item, indice);
      }}
      onBlur={() => {
        setFocado(false);
        foco.aoPerder();
      }}>
      <View style={estilos.faixaTexto}>
        <Text
          style={[
            estilos.titulo,
            {
              color: focado ? cor.foco : cor.repouso,
              textDecorationLine: focado ? 'underline' : 'none',
              textDecorationColor: cor.foco,
            },
          ]}
          numberOfLines={2}>
          {item.titulo}
        </Text>
      </View>
      <View style={estilos.apoio}>
        {item.editoria !== '' && (
          <Text style={[estilos.apoioTexto, estilos.editoria]}>
            {item.editoria}
          </Text>
        )}
        <Text style={estilos.apoioTexto}>{item.apoio}</Text>
      </View>
      <View
        style={[
          estilos.moldura,
          {borderColor: focado ? cor.foco : 'transparent'},
        ]}>
        <View style={estilos.foto}>
          {item.imagem !== '' && (
            <Image
              aria-hidden
              source={{uri: item.imagem}}
              style={estilos.imagem}
              resizeMode="cover"
            />
          )}
        </View>
      </View>
    </Pressable>
  );
}

export const Cartao = memo(CartaoBase);

const estilos = StyleSheet.create({
  cartao: {width: geo.cartao, height: geo.alturaCartao},
  faixaTexto: {
    position: 'absolute',
    left: geo.bordaFoco + geo.respiro,
    top: 0,
    width: geo.foto.w,
    height: geo.faixaTitulo,
    justifyContent: 'flex-end',
  },
  titulo: {
    ...tipo.titulo,
    fontFamily: fonte.negrito,
    includeFontPadding: false,
  },
  apoio: {
    position: 'absolute',
    left: geo.bordaFoco + geo.respiro,
    top: geo.apoioY,
    height: tipo.apoio.lineHeight,
    flexDirection: 'row',
  },
  apoioTexto: {
    ...tipo.apoio,
    fontFamily: fonte.media,
    color: cor.repouso,
    includeFontPadding: false,
  },
  editoria: {letterSpacing: tipo.editoria.letterSpacing},
  moldura: {
    position: 'absolute',
    left: 0,
    top: geo.faixaTexto,
    width: geo.cartao,
    height: geo.moldura,
    borderWidth: geo.bordaFoco,
    padding: geo.respiro,
  },
  foto: {flex: 1, backgroundColor: cor.neutro},
  imagem: {width: '100%', height: '100%'},
});
