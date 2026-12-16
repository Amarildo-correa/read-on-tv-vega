import React, {memo} from 'react';
import {Animated, Pressable, Text, View} from 'react-native';
import {Camadas} from '../Camadas';
import {Icone} from '../Icone';
import {useBotao} from '../../app/botao';
import {focoDaTecla} from '../../app/buscaFoco';
import {dicaDe, type Tecla as TeclaDados} from '../../domain/busca';
import {cor, escala, geo} from '../../theme/tokens';
import {estilos} from './estilos';

export interface PropsTecla {
  tecla: TeclaDados;
  onTecla: (tecla: TeclaDados) => void;
  onFocar: (tecla: TeclaDados) => void;
  onSair: () => void;
  /** Tag da 1ª casa da faixa: o ↑ das letras com variantes vai nativo para ela, antes de o Vega escolher a tecla de cima. */
  acima?: number;
  /**
   * Casa da faixa sem uso: largura 0, não ocupa lugar. Continua `focusable` de propósito: trocar
   * esse prop com a view montada nem sempre chega ao nativo no Stick, e a faixa abria sem ter
   * onde receber o foco. Só o layout muda; as pontas da faixa são de `destinoDe`.
   */
  desativada?: boolean;
}

/**
 * Uma tecla: duas camadas, e o nativo alterna entre elas (som e visual) sem o React. Em
 * repouso a letra é cinza; em foco, amarela e sublinhada. Os comandos (ESPAÇO, LIMPAR,
 * PESQUISAR) têm fundo. O OK age na hora, sem o atraso de `useConfirmacao`: digitar tem de
 * acompanhar o dedo. Quem a usa passa callbacks estáveis, e ela só redesenha se a tecla muda.
 */
export const Tecla = memo(function TeclaBusca({
  tecla,
  onTecla,
  onFocar,
  onSair,
  acima,
  desativada = false,
}: PropsTecla) {
  const botao = useBotao(focoDaTecla(tecla.id), escala.pressBotao, {
    onFocus: () => onFocar(tecla),
    onBlur: onSair,
  });
  // O Pressable repassa à View, mas os tipos dele não declaram os `nextFocus*`.
  const lados = {nextFocusUp: acima};
  const palavra = tecla.rotulo.length > 1;
  /** Só ESPAÇO, LIMPAR e PESQUISAR têm fundo. */
  const comando = tecla.largura > 1;
  const desenhar = (emFoco: boolean) => {
    const corAtual = emFoco ? cor.foco : cor.repouso;
    return tecla.acao.tipo === 'apagar' ? (
      <Icone nome="apagar" tamanho={geo.navItem.icone} cor={corAtual} />
    ) : (
      <Text
        style={[
          estilos.letra,
          palavra ? estilos.palavra : null,
          {color: corAtual},
          emFoco ? estilos.sublinhado : null,
        ]}
        numberOfLines={1}>
        {tecla.rotulo}
      </Text>
    );
  };

  return (
    <Pressable
      {...botao.props}
      role="button"
      aria-label={tecla.aria}
      accessibilityHint={desativada ? undefined : dicaDe(tecla)}
      testID={`tecla-${tecla.id}`}
      {...lados}
      onPress={() => onTecla(tecla)}>
      <Animated.View
        style={[
          estilos.celula,
          {width: desativada ? 0 : geo.busca.tecla.w * tecla.largura},
          botao.estilo,
        ]}>
        <View style={comando ? estilos.pilula : estilos.camadas}>
          <Camadas
            destaque={botao.destaque}
            repouso={botao.repouso}
            estilo={estilos.conteudo}
            desenhar={desenhar}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
});
