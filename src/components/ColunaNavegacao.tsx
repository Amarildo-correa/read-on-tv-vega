import React, {memo, useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {BotaoFoco} from './BotaoFoco';
import {Marca} from './Marca';
import {NAV} from '../domain/catalogo';
import {cor, duracao, fonte, geo, tipo, u} from '../theme/tokens';

type Guia = React.ComponentRef<typeof TVFocusGuideView>;

interface Props {
  /** Guia de foco da coluna: a página aponta nele o item do destino atual. */
  guiaRef: React.Ref<Guia>;
  /** Índice do destino atual em NAV. */
  ativo: number;
  aberta: boolean;
  /** A tela do destino tem título: fechada, a marca sobe para a altura dele. */
  comTitulo: boolean;
  /** Focar um item já troca o destino. */
  onFocarItem: (indice: number) => void;
  /** OK num item: o foco vai para o conteúdo do destino. */
  onEntrar: () => void;
  onSairItem: () => void;
}

const TAMANHO_MARCA = u(40);
const TOPO_MARCA = u(166);
/** Deslocamento até a marca ficar centrada na linha do título da tela. */
const SUBIDA_MARCA =
  geo.margemY + (tipo.telaTitulo.lineHeight - TAMANHO_MARCA) / 2 - TOPO_MARCA;

/** Id do destino no controle de foco. */
export const focoDoDestino = (indice: number): string =>
  `nav:${NAV[indice].id}`;

/** Posição de cada item: grupo do meio a partir de y=324, base de y=846, passo 90. */
const POSICOES = (() => {
  let meio = 0;
  let base = 0;
  return NAV.map((n) =>
    n.grupo === 'meio'
      ? geo.menuContexto.topo + geo.menuContexto.item.passo * meio++
      : geo.navBase + geo.menuContexto.item.passo * base++,
  );
})();

/**
 * Coluna de navegação: fixa à esquerda, com a marca no topo e os destinos em dois grupos.
 * O Vega não tem componente de coluna com foco por D-pad (o Drawer é feito para gestos),
 * então ela é uma `View` com botões focáveis: o foco cartesiano a alcança sozinho.
 */
function ColunaBase({
  guiaRef,
  ativo,
  aberta,
  comTitulo,
  onFocarItem,
  onEntrar,
  onSairItem,
}: Props) {
  // 0: marca no lugar dela; 1: no topo. O nome vai junto e some no caminho.
  const noTopo = comTitulo && !aberta;
  const subida = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(subida, {
      toValue: noTopo ? 1 : 0,
      duration: duracao.coluna,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [noTopo, subida]);
  const translateY = subida.interpolate({
    inputRange: [0, 1],
    outputRange: [0, SUBIDA_MARCA],
  });
  const opacidadeNome = subida.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [1, 0, 0],
  });

  return (
    <TVFocusGuideView
      ref={guiaRef}
      style={[
        estilos.coluna,
        aberta ? estilos.colunaAberta : estilos.colunaFechada,
      ]}>
      <Animated.View
        pointerEvents="none"
        style={[estilos.logo, {transform: [{translateY}]}]}>
        <View style={estilos.marca}>
          <Marca tamanho={TAMANHO_MARCA} />
        </View>
        {/* Aberta, o nome cresce acima da marca: "READ" em cima, "on TV" na linha da marca.
            Nas telas com título ele continua montado, para animar a saída. */}
        {(aberta || comTitulo) && (
          <Animated.View style={[estilos.logo, {opacity: opacidadeNome}]}>
            <Text style={[estilos.nome, estilos.read]}>READ</Text>
            <View style={estilos.onTv}>
              <Text style={[estilos.nome, {color: cor.roxo}]}>on</Text>
              <Text style={[estilos.nome, {marginLeft: u(24)}]}>TV</Text>
            </View>
          </Animated.View>
        )}
      </Animated.View>
      {NAV.map((n, i) => (
        <View key={n.id} style={[estilos.item, {top: POSICOES[i]}]}>
          <BotaoFoco
            foco={focoDoDestino(i)}
            icone={n.icone}
            rotulo={n.rotulo}
            ativo={i === ativo}
            claro={aberta}
            comRotulo={aberta}
            onPress={onEntrar}
            onFocus={() => onFocarItem(i)}
            onBlur={onSairItem}
            testID={`nav-${n.id}`}
          />
        </View>
      ))}
    </TVFocusGuideView>
  );
}

export const ColunaNavegacao = memo(ColunaBase);

const estilos = StyleSheet.create({
  coluna: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  /** Fechada, só a faixa dos ícones e sem fundo: o palco e o cabeçalho aparecem por baixo. */
  colunaFechada: {width: geo.rail, backgroundColor: 'transparent'},
  /** Aberta, opaca e por cima de tudo. */
  colunaAberta: {width: geo.railAberta, backgroundColor: cor.fundo},
  /** Largura fixa: com a coluna fechada, o nome não pode quebrar linha. */
  logo: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: geo.railAberta,
    height: geo.tela.h,
  },
  /** Marca de 40×40 em (112, 166), como no design system. */
  marca: {position: 'absolute', left: u(112), top: TOPO_MARCA},
  nome: {
    ...tipo.logo,
    lineHeight: u(86),
    fontFamily: fonte.negrito,
    color: cor.tinta,
    includeFontPadding: false,
  },
  read: {position: 'absolute', left: u(112), top: u(51)},
  onTv: {position: 'absolute', left: u(166), top: u(132), flexDirection: 'row'},
  item: {position: 'absolute', left: geo.margemX},
});
