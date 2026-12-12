import FastImage from '@amazon-devices/react-native-fast-image';
import React, {createContext, memo, useContext, useEffect} from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {useEscalaPress} from '../app/escalaPress';
import {useFocavel} from '../app/foco';
import type {CartaoVisao} from '../domain/tipos';
import {cor, duracao, escala, fonte, geo, tipo} from '../theme/tokens';

/** O que o OK faz num cartão. O objeto tem de ser estável: o `Carousel` não redesenha. */
export interface AcoesCartao {
  abrir: (item: CartaoVisao) => void;
  /** OK segurado. */
  segurar: (item: CartaoVisao) => void;
  /** OK solto, curto ou longo. */
  soltar: () => void;
}

interface Props {
  item: CartaoVisao;
  /** Posição no trilho. */
  indice: number;
  acoes: AcoesCartao;
  onFocar: (item: CartaoVisao, indice: number) => void;
  /** A foto passa na frente das outras. Vale o da montagem: o `Carousel` não redesenha. */
  prioritaria?: boolean;
}

/** Id do cartão no controle de foco. */
export const focoDoCartao = (id: string): string => `cartao:${id}`;

/**
 * true com o menu de contexto aberto. Vai por contexto porque o `Carousel` não redesenha os
 * itens já montados.
 */
export const ContextoMenu = createContext(false);

/**
 * Cartão da matéria: título (até 2 linhas) e linha de apoio sobre a foto 2:1. Em foco, o
 * título muda de cor e a moldura de 6 px envolve a foto (mudança física, não só de cor).
 * O OK encolhe o cartão (0,96). Com o menu de contexto aberto, ele volta ao tamanho e perde o
 * desenho de foco, mesmo com o OK ainda apertado e o foco ainda aqui.
 */
function CartaoBase({item, indice, acoes, onFocar, prioritaria}: Props) {
  const menuAberto = useContext(ContextoMenu);
  const foco = useFocavel(focoDoCartao(item.id));
  const emFoco = foco.focado && !menuAberto;
  const press = useEscalaPress(escala.press);
  const desencolher = press.soltar;

  useEffect(() => {
    if (menuAberto) {
      desencolher();
    }
  }, [menuAberto, desencolher]);

  return (
    <Pressable
      ref={foco.ref}
      role="button"
      aria-label={item.titulo}
      style={estilos.cartao}
      delayLongPress={duracao.segurarOk}
      onPress={() => acoes.abrir(item)}
      onLongPress={() => acoes.segurar(item)}
      onPressIn={() => {
        // A repetição do OK segurado não pode encolher de novo com o menu aberto.
        if (!menuAberto) {
          press.apertar();
        }
      }}
      onPressOut={() => {
        press.soltar();
        acoes.soltar();
      }}
      onFocus={() => {
        foco.aoReceber();
        onFocar(item, indice);
      }}
      onBlur={foco.aoPerder}>
      <Animated.View style={[estilos.cartao, press.estilo]}>
        <View style={estilos.faixaTexto}>
          <Text
            style={[
              estilos.titulo,
              {
                color: emFoco ? cor.foco : cor.repouso,
                textDecorationLine: emFoco ? 'underline' : 'none',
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
            {borderColor: emFoco ? cor.foco : 'transparent'},
          ]}>
          <View style={estilos.foto}>
            {item.imagem !== '' && (
              <FastImage
                aria-hidden
                source={{
                  uri: item.imagem,
                  priority: prioritaria
                    ? FastImage.priority.high
                    : FastImage.priority.normal,
                }}
                style={estilos.imagem}
                resizeMode={FastImage.resizeMode.cover}
              />
            )}
          </View>
        </View>
      </Animated.View>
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
