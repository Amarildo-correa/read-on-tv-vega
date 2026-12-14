import React, {useEffect, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {BotaoFoco} from './BotaoFoco';
import {PainelLateral} from './PainelLateral';
import {ACAO_INICIAL, ACOES_CARTAO} from '../domain/catalogo';
import type {AcaoCartao} from '../domain/tipos';
import {cor, fonte, geo, tipo} from '../theme/tokens';

/** Id da ação no controle de foco. */
export const focoDaAcao = (id: AcaoCartao['id']): string => `acao:${id}`;

interface Props {
  /** Título da matéria de onde o menu foi aberto. */
  titulo: string;
  /** false: o menu está de saída. */
  aberto: boolean;
  onAcao: (acao: AcaoCartao) => void;
  /** A saída terminou: já pode desmontar. */
  onFechado: () => void;
}

/**
 * Menu de contexto do cartão (OK segurado): um `PainelLateral` com
 * três blocos: `top` (Topo), `main` (título da matéria e as ações dela) e `bottom` (Fechar); as
 * ações vêm de `ACOES_CARTAO`. O foco inicial é o Ler (`ACAO_INICIAL`),
 * e quem o leva até lá é o Início, quando o OK longo é solto. Até lá, com o OK ainda apertado,
 * o Ler já aparece com o desenho de foco.
 */
export function MenuContexto({titulo, aberto, onAcao, onFechado}: Props) {
  // Vira true no primeiro foco de verdade; daí em diante o desenho segue só o foco.
  const [focoChegou, setFocoChegou] = useState(false);

  useEffect(() => {
    // Reaberto durante a saída: o Ler volta a ser desenhado até o foco chegar.
    if (aberto) {
      setFocoChegou(false);
    }
  }, [aberto]);

  const botoes = (grupo: AcaoCartao['grupo']) =>
    ACOES_CARTAO.filter((a) => a.grupo === grupo).map((a) => (
      <BotaoFoco
        key={a.id}
        foco={focoDaAcao(a.id)}
        icone={a.icone}
        rotulo={a.rotulo}
        claro
        destacado={a.id === ACAO_INICIAL && !focoChegou}
        onFocus={() => setFocoChegou(true)}
        onPress={() => onAcao(a)}
        testID={`acao-${a.id}`}
      />
    ));

  return (
    <PainelLateral aberto={aberto} onFechado={onFechado}>
      <View style={estilos.top}>{botoes('topo')}</View>
      <View style={estilos.main}>
        <Text style={estilos.titulo} numberOfLines={4}>
          {titulo}
        </Text>
        {botoes('meio')}
      </View>
      <View style={estilos.bottom}>{botoes('base')}</View>
    </PainelLateral>
  );
}

const estilos = StyleSheet.create({
  top: {position: 'absolute', top: geo.margemY},
  /**
   * Termina no 3º botão, contado do 2º item da coluna de navegação: o título cresce para cima
   * e os botões não mudam de lugar.
   */
  main: {
    position: 'absolute',
    top: 0,
    height:
      geo.menuContexto.topo +
      geo.menuContexto.item.passo * 4 -
      (geo.menuContexto.item.passo - geo.menuContexto.item.h),
    justifyContent: 'flex-end',
    // O mesmo passo entre botões da coluna de navegação.
    rowGap: geo.menuContexto.item.passo - geo.menuContexto.item.h,
  },
  bottom: {position: 'absolute', bottom: geo.margemY},
  titulo: {
    ...tipo.menuTitulo,
    fontFamily: fonte.semi,
    color: cor.cinzaEscuro,
    marginLeft: geo.navItem.padding,
    width: geo.menuContexto.item.w + geo.navItem.padding,
    includeFontPadding: false,
  },
});
