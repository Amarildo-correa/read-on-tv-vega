import React, {memo, useContext, useEffect, useState} from 'react';
import {
  Animated,
  findNodeHandle,
  Pressable,
  ScrollView,
  Text,
} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {Camadas} from '../Camadas';
import {estilos} from './estilos';
import {focoDoHistorico} from '../../app/buscaFoco';
import {useLido} from '../../app/entrada';
import {ContextoFoco, useFocavel} from '../../app/foco';
import {usePisca} from '../../app/pisca';
import type {ItemHistorico} from '../../domain/historico';
import {historicoVoz} from '../../services/historicoVoz';
import {cor} from '../../theme/tokens';

interface PropsItem {
  item: ItemHistorico;
  onFocar?: () => void;
  acima?: number;
  esquerda?: number;
}

/** Um texto do histórico: recebe o foco, mas o OK ainda não faz nada (nem encolhe o item). */
const Item = memo(function ItemDoHistorico({
  item,
  onFocar,
  acima,
  esquerda,
}: PropsItem) {
  const focavel = useFocavel(focoDoHistorico(item.id), {onFocus: onFocar});
  // Cobre o instante em que as duas camadas de um item novo aparecem juntas.
  const opacity = usePisca(item.id);
  // O Pressable repassa à View, mas os tipos dele não declaram os `nextFocus*`.
  const lados = {nextFocusUp: acima, nextFocusLeft: esquerda};
  return (
    <Pressable
      ref={focavel.ref}
      focusable
      role="listitem"
      aria-label={item.texto}
      testID={`historico-${item.id}`}
      {...lados}>
      <Animated.View style={[estilos.itemHistorico, {opacity}]}>
        <Camadas
          destaque={focavel.destaque}
          repouso={focavel.repouso}
          estilo={estilos.conteudoHistorico}
          desenhar={(emFoco) => (
            <Text
              style={[
                estilos.textoHistorico,
                {color: emFoco ? cor.foco : cor.repouso},
                emFoco ? estilos.sublinhado : null,
              ]}
              numberOfLines={1}>
              {item.texto}
            </Text>
          )}
        />
      </Animated.View>
    </Pressable>
  );
});

interface Props {
  onFocar?: () => void;
  /** Ids de foco para onde o 1º item sobe e para onde o ← de qualquer um sai. */
  cima: string;
  esquerda?: string;
}

/**
 * Histórico de pesquisa, abaixo do teclado, do mais novo ao mais antigo. Entre os itens quem
 * anda é o Vega, e a lista rola atrás do foco; as saídas são `nextFocus*` nativos, e o guia
 * prende o resto. Sem itens, não aparece.
 */
export const Historico = memo(function HistoricoBusca({
  onFocar,
  cima,
  esquerda,
}: Props) {
  const itens = useLido(historicoVoz);
  const controle = useContext(ContextoFoco);
  const [tags, setTags] = useState<{cima?: number; esquerda?: number}>({});
  useEffect(() => {
    const tag = (id?: string) => {
      const no = id === undefined ? undefined : controle?.no(id);
      return (no && findNodeHandle(no)) || undefined;
    };
    setTags({cima: tag(cima), esquerda: tag(esquerda)});
  }, [controle, cima, esquerda]);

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
      <ScrollView
        style={estilos.listaHistorico}
        showsVerticalScrollIndicator={false}>
        {itens.map((item, i) => (
          <Item
            key={item.id}
            item={item}
            onFocar={onFocar}
            acima={i === 0 ? tags.cima : undefined}
            esquerda={tags.esquerda}
          />
        ))}
      </ScrollView>
    </TVFocusGuideView>
  );
});
