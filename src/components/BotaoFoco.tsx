import React from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {Camadas} from './Camadas';
import {Icone} from './Icone';
import {useBotao} from '../app/botao';
import {useConfirmacao} from '../app/confirmacao';
import {DESENHO} from '../app/foco';
import type {NomeIcone} from '../domain/tipos';
import {cor, escala, fonte, geo, tipo} from '../theme/tokens';

/** Regra única de cor por estado: foco `foco`; ativo `tinta`; repouso `repouso`. */
export const corDoEstado = (focado: boolean, ativo: boolean): string =>
  focado ? cor.foco : ativo ? cor.tinta : cor.repouso;

/** Cor do traço sob o botão: `foco` em foco; `tinta` no ativo; sem traço no repouso. */
export const corDoTraco = (focado: boolean, ativo: boolean): string =>
  focado ? cor.foco : ativo ? cor.tinta : 'transparent';

interface Props {
  /** Sem ícone, o botão é só o texto, sem largura mínima. */
  icone?: NomeIcone;
  rotulo: string;
  /** Definido: o botão é uma opção de um grupo, e a marcada leva um check à direita. */
  marcado?: boolean;
  /** Destino atual / ativado: ícone sólido e cor `tinta`. */
  ativo?: boolean;
  /** Zona em foco (coluna aberta, menu de contexto): cor `tinta` sem trocar para o ícone sólido. */
  claro?: boolean;
  /** Mostra o rótulo (a coluna aberta, o menu de contexto, os botões de tela). */
  comRotulo?: boolean;
  /** Desenha o estado de foco antes de o foco chegar (a ação inicial do menu de contexto). */
  destacado?: boolean;
  hasTVPreferredFocus?: boolean;
  /** Id no controle de foco da tela, para receber o foco por código. */
  foco: string;
  onPress?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  testID?: string;
}

/**
 * Botão da coluna de navegação, do menu de contexto, das telas de destino, de Configurações
 * e do Voltar: ícone + rótulo + traço de foco. O OK encolhe o botão ao apertar e ele volta ao soltar
 * (a ação roda `duracao.confirmar` depois de soltar).
 */
export function BotaoFoco({
  icone,
  rotulo,
  marcado,
  ativo = false,
  claro = false,
  comRotulo = true,
  destacado = false,
  hasTVPreferredFocus,
  foco,
  onPress,
  onFocus,
  onBlur,
  testID,
}: Props) {
  const botao = useBotao(foco, escala.pressBotao, {
    onFocus,
    onBlur,
    desenho: destacado ? DESENHO.foco : DESENHO.segue,
  });
  const confirmar = useConfirmacao();

  /** Do ícone ao fim do rótulo: é a largura do traço. */
  const desenhar = (emFoco: boolean) => {
    const corAtual = corDoEstado(emFoco, ativo || claro);
    return (
      <>
        {icone ? (
          <Icone
            nome={icone}
            tamanho={geo.navItem.icone}
            cor={corAtual}
            solido={ativo || emFoco}
          />
        ) : null}
        {comRotulo ? (
          <Text
            style={[
              estilos.rotulo,
              icone ? estilos.aposIcone : null,
              {color: corAtual},
            ]}
            numberOfLines={1}>
            {rotulo}
          </Text>
        ) : null}
        {marcado ? (
          <View style={estilos.check}>
            <Icone nome="check" tamanho={geo.navItem.icone} cor={corAtual} />
          </View>
        ) : null}
        <View
          style={[estilos.traco, {backgroundColor: corDoTraco(emFoco, ativo)}]}
        />
      </>
    );
  };

  return (
    <Pressable
      {...botao.props}
      role={marcado === undefined ? 'button' : 'radio'}
      aria-checked={marcado}
      aria-label={rotulo}
      testID={testID}
      hasTVPreferredFocus={hasTVPreferredFocus}
      onPress={onPress && (() => confirmar(onPress))}>
      <Animated.View
        style={[
          estilos.item,
          !comRotulo ? estilos.soIcone : icone ? estilos.comRotulo : null,
          botao.estilo,
        ]}>
        <View style={estilos.camadas}>
          <Camadas
            destaque={botao.destaque}
            repouso={botao.repouso}
            // Opções têm a mesma largura: o traço vai até onde fica o check.
            estilo={[
              estilos.conteudo,
              marcado === undefined ? null : estilos.opcao,
            ]}
            desenhar={desenhar}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  item: {
    height: geo.navItem.h,
    paddingHorizontal: geo.navItem.padding,
    flexDirection: 'row',
    alignItems: 'center',
  },
  camadas: {alignSelf: 'stretch'},
  conteudo: {flex: 1, flexDirection: 'row', alignItems: 'center'},
  comRotulo: {minWidth: geo.navItem.w},
  soIcone: {width: geo.navItem.h},
  rotulo: {
    ...tipo.nav,
    fontFamily: fonte.semi,
    includeFontPadding: false,
  },
  aposIcone: {marginLeft: geo.navItem.vaoIcone},
  opcao: {width: geo.ajustes.opcao},
  check: {position: 'absolute', right: 0},
  traco: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: geo.navItem.vao / 2,
    height: geo.traco,
  },
});
