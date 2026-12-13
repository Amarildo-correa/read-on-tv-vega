import React, {memo} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {BotaoFoco} from './BotaoFoco';
import {Marca} from './Marca';
import {NAV} from '../domain/catalogo';
import {cor, fonte, geo, tipo, u} from '../theme/tokens';

type Guia = React.ComponentRef<typeof TVFocusGuideView>;

interface Props {
  /** Guia de foco da coluna: a página aponta nele o item do destino atual. */
  guiaRef: React.Ref<Guia>;
  /** Índice do destino atual em NAV. */
  ativo: number;
  aberta: boolean;
  /** Focar um item já troca o destino. */
  onFocarItem: (indice: number) => void;
  /** OK num item: o foco vai para o conteúdo do destino. */
  onEntrar: () => void;
  onSairItem: () => void;
}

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
function ColunaBase({guiaRef, ativo, aberta, onFocarItem, onEntrar, onSairItem}: Props) {
  return (
    <TVFocusGuideView
      ref={guiaRef}
      style={[
        estilos.coluna,
        aberta ? estilos.colunaAberta : estilos.colunaFechada,
      ]}>
      <View style={estilos.marca}>
        <Marca tamanho={u(40)} />
      </View>
      {/* Aberta, o nome cresce acima da marca: "READ" em cima, "on TV" na linha da marca. */}
      {aberta && (
        <>
          <Text style={[estilos.nome, estilos.read]}>READ</Text>
          <View style={estilos.onTv}>
            <Text style={[estilos.nome, {color: cor.roxo}]}>on</Text>
            <Text style={[estilos.nome, {marginLeft: u(24)}]}>TV</Text>
          </View>
        </>
      )}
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
  /** Marca de 40×40 em (112, 166), como no design system; não muda ao abrir a coluna. */
  marca: {position: 'absolute', left: u(112), top: u(166)},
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
