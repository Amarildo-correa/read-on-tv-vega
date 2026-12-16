import React, {
  createContext,
  memo,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {Animated, findNodeHandle, Pressable, Text, View} from 'react-native';
import {Carousel, type CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {Camadas} from '../Camadas';
import {Icone} from '../Icone';
import {estilos} from './estilos';
import {criarAdaptador} from '../../app/adaptador';
import {focoDoHistorico} from '../../app/buscaFoco';
import {useBotao} from '../../app/botao';
import {ContextoFoco} from '../../app/foco';
import {rotuloDoItem, type ItemHistorico} from '../../domain/historico';
import {cor, duracao, escala, geo} from '../../theme/tokens';

/**
 * Vai por contexto: o Carousel só redesenha um item quando a chave dele muda, então o que muda
 * com o item montado (a tag da tecla à esquerda, o aviso de foco) não passa pelo `renderItem`.
 */
interface Lados {
  esquerda?: number;
  onFocar?: () => void;
  /** Avisa qual item recebeu o foco: é onde o → do teclado volta a entrar. */
  lembrar?: (id: string | null) => void;
}
const ContextoLados = createContext<Lados>({});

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
  const {esquerda, onFocar, lembrar} = useContext(ContextoLados);
  const botao = useBotao(focoDoHistorico(item.id), escala.pressBotao, {
    onFocus: () => {
      lembrar?.(item.id);
      onFocar?.();
    },
    onBlur: () => lembrar?.(null),
  });
  // O Pressable repassa à View, mas os tipos dele não declaram os `nextFocus*`.
  const lados = {nextFocusLeft: esquerda};
  return (
    <View style={estilos.celulaHistorico}>
      <Pressable
        {...botao.props}
        focusable
        role="listitem"
        aria-label={rotuloDoItem(item)}
        testID={`historico-${item.id}`}
        style={estilos.itemHistorico}
        {...lados}>
        <Animated.View style={botao.estilo}>
          <Camadas
            destaque={botao.destaque}
            repouso={botao.repouso}
            estilo={estilos.conteudoHistorico}
            desenhar={(emFoco) => {
              const cx = emFoco
                ? cor.foco
                : item.falha
                ? cor.suave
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
                    {rotuloDoItem(item)}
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
  /** O histórico como estava na última atualização: não acompanha o que chega depois. */
  itens: readonly ItemHistorico[];
  onFocar?: () => void;
  /** Id do item que recebeu o foco, ou null quando o foco saiu dele. */
  lembrar?: (id: string | null) => void;
  /** Id de foco para onde o ← de qualquer item sai (o botão Atualizar). */
  esquerda?: string;
}

/**
 * Histórico de pesquisa, na coluna à direita do teclado, do mais novo ao mais antigo. Ele só
 * muda quando o dono troca `itens` e remonta a coluna (botão Atualizar): sempre começa no topo. Um `Carousel` vertical, como as linhas do Início, cuida do foco, da rolagem e da reciclagem: o
 * foco fica ancorado no 1º lugar e o trilho rola até o fim da lista. A saída é um
 * `nextFocusLeft` nativo; o guia prende o resto. Sem itens, não aparece.
 */
export const Historico = memo(function HistoricoBusca({
  itens,
  onFocar,
  lembrar,
  esquerda,
}: Props) {
  const controle = useContext(ContextoFoco);
  const [tag, setTag] = useState<number | undefined>();
  useEffect(() => {
    const no = esquerda === undefined ? undefined : controle?.no(esquerda);
    setTag((no && findNodeHandle(no)) || undefined);
  }, [controle, esquerda]);
  const adaptador = useMemo(() => criarAdaptador(itens), [itens]);
  const lados = useMemo(
    () => ({esquerda: tag, onFocar, lembrar}),
    [tag, onFocar, lembrar],
  );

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
          selectionStrategy="anchored"
          itemStyle={ESTILO_LISTA}
          animationDuration={ANIMACAO_LISTA}
        />
      </ContextoLados.Provider>
    </TVFocusGuideView>
  );
});
