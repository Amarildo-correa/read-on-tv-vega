import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {Carousel, type CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import type {Aba} from '../domain/tipos';
import {criarAdaptador} from '../app/adaptador';
import {useBotao} from '../app/botao';
import {useTemporizador} from '../app/temporizador';
import {corDoEstado, corDoTraco} from './BotaoFoco';
import {Camadas} from './Camadas';
import {abas, cor, duracao, escala, fonte, geo, tipo} from '../theme/tokens';

/** x do texto da aba selecionada: o mesmo do título do cartão em foco. */
const X_TEXTO = geo.focoX + geo.bordaFoco + geo.respiro;

const ESTILO_ABAS = {
  itemPadding: geo.aba.vao,
  selectedItemScaleFactor: 1,
  pressedItemScaleFactor: 1,
};

const ANIMACAO_ABAS = {itemScrollDuration: duracao.passoAba};

/** Id da aba no controle de foco. */
export const focoDaAba = (id: string): string => `aba:${id}`;

interface Props {
  /** Vêm com a carga das matérias. */
  itens: Aba[];
  /** Id da aba. */
  selecionada: string;
  onSelecionar: (id: string) => void;
  onFocar: () => void;
  /** OK numa aba: o foco vai para o 1º cartão da editoria. */
  onEntrar: (id: string) => void;
  /** Coluna aberta: os peeks da esquerda somem. */
  coluna: boolean;
}

/**
 * Estado comum das abas. Vai por contexto porque o Carousel só redesenha um item quando a
 * chave dele muda: uma prop nova passada pelo `renderItem` não chegaria às abas montadas.
 */
interface EstadoAbas {
  /** Posição da selecionada. */
  selecionada: number;
  /** Foco nas abas: todas sobem para `tinta`. */
  zona: boolean;
  coluna: boolean;
  aoReceber: (id: string) => void;
  aoSair: () => void;
  aoEntrar: (id: string) => void;
}

const ContextoAbas = createContext<EstadoAbas>({
  selecionada: 0,
  zona: false,
  coluna: false,
  aoReceber: () => {},
  aoSair: () => {},
  aoEntrar: () => {},
});

function AbaItem({aba, indice}: {aba: Aba; indice: number}) {
  const {selecionada, zona, coluna, aoReceber, aoSair, aoEntrar} =
    useContext(ContextoAbas);
  const botao = useBotao(focoDaAba(aba.id), escala.pressBotao, {
    onFocus: () => aoReceber(aba.id),
    onBlur: aoSair,
  });
  const ativa = indice === selecionada;
  const desenhar = (focada: boolean) => (
    <>
      <Text
        style={[estilos.rotulo, {color: corDoEstado(focada, ativa || zona)}]}
        numberOfLines={1}>
        {aba.rotulo}
      </Text>
      {/* Traço sob o texto: amarelo = foco do controle; claro = editoria ativada. */}
      <View
        style={[estilos.traco, {backgroundColor: corDoTraco(focada, ativa)}]}
      />
    </>
  );
  return (
    <Pressable
      {...botao.props}
      role="button"
      aria-label={aba.rotulo}
      aria-selected={ativa}
      style={coluna && indice <= selecionada && estilos.escondida}
      onPress={() => aoEntrar(aba.id)}>
      <Animated.View style={[estilos.aba, botao.estilo]}>
        <Camadas
          destaque={botao.destaque}
          repouso={botao.repouso}
          estilo={estilos.conteudo}
          desenhar={desenhar}
        />
      </Animated.View>
    </Pressable>
  );
}

const renderAba = ({item, index}: CarouselRenderInfo<Aba>) => (
  <AbaItem aba={item} indice={index} />
);

/**
 * Trilho de abas: um `Carousel` horizontal como o dos cartões, que cuida do deslize, do foco
 * e da reciclagem. A aba selecionada fica ancorada com o texto alinhado ao do cartão em foco.
 * O cabeçalho cobre a tela inteira: as abas anteriores aparecem como peek à esquerda (somem
 * com a coluna aberta) e as seguintes são cortadas pela borda direita. Nas abas o foco é a
 * seleção.
 */
function AbasBase({
  itens,
  selecionada: idSelecionada,
  onSelecionar,
  onFocar,
  onEntrar,
  coluna,
}: Props) {
  const adaptador = useMemo(() => criarAdaptador<Aba>(itens), [itens]);
  const selecionada = Math.max(
    0,
    itens.findIndex((a) => a.id === idSelecionada),
  );
  const [zona, setZona] = useState(false);
  const apagarZona = useTemporizador();
  /** Só na montagem: depois, quem move a seleção é o próprio Carousel. */
  const inicial = useRef(selecionada).current;

  const aoReceber = useCallback(
    (id: string) => {
      apagarZona.cancelar();
      setZona(true);
      onFocar();
      onSelecionar(id);
    },
    [apagarZona, onFocar, onSelecionar],
  );

  // Sair de uma aba só apaga a zona se o foco não foi para outra aba.
  const aoSair = useCallback(
    () => apagarZona.agendar(() => setZona(false), duracao.trocaFoco),
    [apagarZona],
  );

  const estado = useMemo(
    () => ({
      selecionada,
      zona,
      coluna,
      aoReceber,
      aoSair,
      aoEntrar: onEntrar,
    }),
    [selecionada, zona, coluna, aoReceber, aoSair, onEntrar],
  );

  return (
    <View style={estilos.cabecalho}>
      <ContextoAbas.Provider value={estado}>
        <Carousel<Aba>
          uniqueId="abas"
          testID="abas"
          dataAdapter={adaptador}
          renderItem={renderAba}
          orientation="horizontal"
          containerStyle={estilos.trilho}
          initialStartIndex={inicial}
          renderedItemsCount={abas.renderizadas}
          numOffsetItems={abas.deslocadas}
          navigableScrollAreaMargin={X_TEXTO - geo.aba.padding}
          selectionStrategy="anchored"
          itemStyle={ESTILO_ABAS}
          animationDuration={ANIMACAO_ABAS}
        />
      </ContextoAbas.Provider>
      <View style={estilos.regua} />
    </View>
  );
}

export const Abas = memo(AbasBase);

const estilos = StyleSheet.create({
  /** Largura inteira da tela; quem posiciona é a tela Início. */
  cabecalho: {
    width: geo.tela.w,
    height: geo.cabecalho,
    justifyContent: 'flex-end',
    backgroundColor: cor.fundo,
  },
  trilho: {width: geo.tela.w, height: geo.aba.altura},
  aba: {height: geo.aba.altura},
  conteudo: {
    height: geo.aba.altura,
    paddingHorizontal: geo.aba.padding,
    justifyContent: 'center',
  },
  escondida: {opacity: 0},
  rotulo: {...tipo.aba, fontFamily: fonte.semi, includeFontPadding: false},
  traco: {
    position: 'absolute',
    left: geo.aba.padding,
    right: geo.aba.padding,
    bottom: 0,
    height: geo.traco,
  },
  regua: {height: geo.regua, backgroundColor: cor.regua},
});
