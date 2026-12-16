import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {Animated, findNodeHandle, Pressable, Text, View} from 'react-native';
import {
  Carousel,
  type CarouselRenderInfo,
  type CarouselSelectionChangeEvent,
} from '@amazon-devices/vega-carousel';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {Camadas} from '../Camadas';
import {Icone} from '../Icone';
import {estilos} from './estilos';
import {criarAdaptador} from '../../app/adaptador';
import {focoDoHistorico} from '../../app/buscaFoco';
import {useBotao} from '../../app/botao';
import {useLido, Valor} from '../../app/entrada';
import {ContextoFoco} from '../../app/foco';
import {usePisca} from '../../app/pisca';
import type {ItemHistorico} from '../../domain/historico';
import {historicoVoz} from '../../services/historicoVoz';
import {cor, duracao, escala, geo} from '../../theme/tokens';

/**
 * Vai por contexto: o Carousel só redesenha um item quando a chave dele muda, então o que muda
 * com o item montado (a tag da tecla à esquerda, o aviso de foco) não passa pelo `renderItem`.
 */
interface Lados {
  esquerda?: number;
  onFocar?: () => void;
}
const ContextoLados = createContext<Lados>({});

/**
 * Índice do 1º item que aparece na coluna agora: é onde o foco entra vindo do teclado, mesmo
 * com a lista rolada. Com o foco preso no 1º lugar é o item selecionado; nos últimos
 * `visiveis` a lista para de rolar e o foco desce, então o 1º da vista fica parado.
 */
export const primeiroVisivel = new Valor(0);

/** O Carousel vertical só rola: o foco anda entre os itens e a escala é do `useBotao`. */
const ESTILO_LISTA = {
  itemPadding: geo.busca.historico.entre,
  itemPaddingOnSelection: geo.busca.historico.entre,
  selectedItemScaleFactor: 1,
  pressedItemScaleFactor: 1,
};
const ANIMACAO_LISTA = {itemScrollDuration: duracao.passoLinha};

/** Um texto do histórico: recebe o foco e encolhe ao OK, que ainda não faz nada. */
const Item = memo(function ItemDoHistorico({item}: {item: ItemHistorico}) {
  const {esquerda, onFocar} = useContext(ContextoLados);
  const botao = useBotao(focoDoHistorico(item.id), escala.pressBotao, {
    onFocus: onFocar,
  });
  // Cobre o instante em que as duas camadas de um item novo aparecem juntas.
  const opacity = usePisca(item.id);
  // O Pressable repassa à View, mas os tipos dele não declaram os `nextFocus*`.
  const lados = {nextFocusLeft: esquerda};
  return (
    <View style={estilos.celulaHistorico}>
      <Pressable
        {...botao.props}
        focusable
        role="listitem"
        aria-label={item.texto}
        testID={`historico-${item.id}`}
        style={estilos.itemHistorico}
        {...lados}>
        <Animated.View style={[botao.estilo, {opacity}]}>
          <Camadas
            destaque={botao.destaque}
            repouso={botao.repouso}
            estilo={estilos.conteudoHistorico}
            desenhar={(emFoco) => {
              const cx = emFoco
                ? cor.foco
                : item.falha
                ? cor.cinzaEscuro
                : cor.repouso;
              return (
                <>
                  <View style={estilos.iconeHistorico}>
                    <Icone
                      nome="historico"
                      tamanho={geo.busca.historico.icone}
                      cor={cx}
                    />
                  </View>
                  <Text
                    style={[
                      estilos.textoHistorico,
                      {color: cx},
                      emFoco ? estilos.sublinhado : null,
                    ]}
                    numberOfLines={2}
                    ellipsizeMode="tail">
                    {item.texto}
                  </Text>
                </>
              );
            }}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
});

const renderItem = ({item}: CarouselRenderInfo<ItemHistorico>) => (
  <Item item={item} />
);

interface Props {
  onFocar?: () => void;
  /** Id de foco para onde o ← de qualquer item sai (o teclado). */
  esquerda?: string;
}

/**
 * Histórico de pesquisa, na coluna à direita do teclado, do mais novo ao mais antigo. Um
 * `Carousel` vertical cuida do foco, da rolagem e da reciclagem: a seleção anda pela lista e
 * o foco fica preso no 1º lugar e o trilho rola; o foco só sai do lugar nos últimos `visiveis` itens. A saída é um `nextFocusLeft` nativo; o guia prende o resto. Sem
 * itens, não aparece.
 */
export const Historico = memo(function HistoricoBusca({
  onFocar,
  esquerda,
}: Props) {
  const itens = useLido(historicoVoz);
  const controle = useContext(ContextoFoco);
  const [tag, setTag] = useState<number | undefined>();
  useEffect(() => {
    const no = esquerda === undefined ? undefined : controle?.no(esquerda);
    setTag((no && findNodeHandle(no)) || undefined);
  }, [controle, esquerda]);
  // A coluna nasce no topo: a lista de uma montagem anterior não vale.
  useEffect(() => {
    primeiroVisivel.definir(0);
  }, []);
  const total = itens.length;
  const aoSelecionar = useCallback(
    ({selectedIndex}: CarouselSelectionChangeEvent) => {
      primeiroVisivel.definir(
        Math.max(
          0,
          Math.min(selectedIndex, total - geo.busca.historico.visiveis),
        ),
      );
    },
    [total],
  );
  const adaptador = useMemo(() => criarAdaptador(itens), [itens]);
  const lados = useMemo(() => ({esquerda: tag, onFocar}), [tag, onFocar]);

  if (itens.length === 0) {
    return null;
  }
  return (
    <TVFocusGuideView
      trapFocusUp
      trapFocusDown
      trapFocusLeft
      trapFocusRight
      role="list"
      aria-label="Histórico de pesquisa"
      style={estilos.historico}>
      <Text style={estilos.tituloHistorico}>Histórico de pesquisa</Text>
      <ContextoLados.Provider value={lados}>
        <Carousel<ItemHistorico>
          uniqueId="historico"
          dataAdapter={adaptador}
          renderItem={renderItem}
          orientation="vertical"
          containerStyle={estilos.listaHistorico}
          selectionStrategy="pinned"
          pinnedSelectedItemOffset="0%"
          onSelectionChanged={aoSelecionar}
          itemStyle={ESTILO_LISTA}
          animationDuration={ANIMACAO_LISTA}
        />
      </ContextoLados.Provider>
    </TVFocusGuideView>
  );
});
