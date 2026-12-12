import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Carousel, type CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import {ABAS} from '../domain/catalogo';
import type {Aba} from '../domain/tipos';
import {useFocavel} from '../app/foco';
import {corDoEstado} from './BotaoFoco';
import {abas, cor, duracao, fonte, geo, tipo} from '../theme/tokens';

/** x do texto da aba selecionada: o mesmo do título do cartão em foco. */
const X_TEXTO = geo.focoX + geo.bordaFoco + geo.respiro;

const ESTILO_ABAS = {
  itemPadding: geo.aba.vao,
  selectedItemScaleFactor: 1,
  pressedItemScaleFactor: 1,
};

const ANIMACAO_ABAS = {itemScrollDuration: duracao.passoAba};

const adaptador = {
  getItem: (i: number): Aba | undefined => ABAS[i],
  getItemCount: () => ABAS.length,
  getItemKey: (info: CarouselRenderInfo<Aba>) => info.item.id,
  notifyDataError: () => false,
};

/** Id da aba no controle de foco. */
export const focoDaAba = (indice: number): string => `aba:${ABAS[indice].id}`;

interface Props {
  selecionada: number;
  onSelecionar: (indice: number) => void;
  onFocar: () => void;
  /** Coluna aberta: os peeks da esquerda somem. */
  coluna: boolean;
}

/**
 * Estado comum das abas. Vai por contexto porque o Carousel só redesenha um item quando a
 * chave dele muda: uma prop nova passada pelo `renderItem` não chegaria às abas montadas.
 */
interface EstadoAbas {
  selecionada: number;
  /** Foco nas abas: todas sobem para `tinta`. */
  zona: boolean;
  coluna: boolean;
  aoReceber: (indice: number) => void;
  aoSair: () => void;
}

const ContextoAbas = createContext<EstadoAbas>({
  selecionada: 0,
  zona: false,
  coluna: false,
  aoReceber: () => {},
  aoSair: () => {},
});

function AbaItem({aba, indice}: {aba: Aba; indice: number}) {
  const {selecionada, zona, coluna, aoReceber, aoSair} =
    useContext(ContextoAbas);
  const [focada, setFocada] = useState(false);
  const foco = useFocavel(focoDaAba(indice));
  const ativa = indice === selecionada;
  return (
    <Pressable
      ref={foco.ref}
      role="button"
      aria-label={aba.rotulo}
      aria-selected={ativa}
      style={[
        estilos.aba,
        coluna && indice <= selecionada && estilos.escondida,
      ]}
      onFocus={() => {
        setFocada(true);
        foco.aoReceber();
        aoReceber(indice);
      }}
      onBlur={() => {
        setFocada(false);
        foco.aoPerder();
        aoSair();
      }}>
      <Text
        style={[estilos.rotulo, {color: corDoEstado(focada, ativa || zona)}]}
        numberOfLines={1}>
        {aba.rotulo}
      </Text>
      {/* Traço sob o texto: amarelo = foco do controle; claro = editoria ativada. */}
      <View
        style={[
          estilos.traco,
          {
            backgroundColor: focada
              ? cor.foco
              : ativa
              ? cor.tinta
              : 'transparent',
          },
        ]}
      />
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
function AbasBase({selecionada, onSelecionar, onFocar, coluna}: Props) {
  const [zona, setZona] = useState(false);
  const timerZona = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Só na montagem: depois, quem move a seleção é o próprio Carousel. */
  const inicial = useRef(selecionada).current;

  const aoReceber = useCallback(
    (indice: number) => {
      if (timerZona.current) {
        clearTimeout(timerZona.current);
      }
      setZona(true);
      onFocar();
      onSelecionar(indice);
    },
    [onFocar, onSelecionar],
  );

  // Sair de uma aba só apaga a zona se o foco não foi para outra aba.
  const aoSair = useCallback(() => {
    if (timerZona.current) {
      clearTimeout(timerZona.current);
    }
    timerZona.current = setTimeout(() => setZona(false), duracao.trocaFoco);
  }, []);

  useEffect(
    () => () => {
      if (timerZona.current) {
        clearTimeout(timerZona.current);
      }
    },
    [],
  );

  const estado = useMemo(
    () => ({selecionada, zona, coluna, aoReceber, aoSair}),
    [selecionada, zona, coluna, aoReceber, aoSair],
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
  aba: {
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
