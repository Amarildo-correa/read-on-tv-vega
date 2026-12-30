import React from 'react';
import {Animated, Modal, StyleSheet, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {BotaoFoco} from './BotaoFoco';
import {useDeslize} from '../app/deslize';
import {cor, fonte, geo, tipo} from '../theme/tokens';

/** Ids dos botões no controle de foco. */
export const FOCO_CANCELAR = 'dialogo:cancelar';
export const FOCO_CONFIRMAR = 'dialogo:confirmar';

interface Props {
  visivel: boolean;
  titulo: string;
  mensagem: string;
  /** Rótulo do botão que confirma. */
  confirmar: string;
  onConfirmar: () => void;
  /** Botão Cancelar ou Voltar do controle. */
  onCancelar: () => void;
  /** O diálogo apareceu: hora de garantir o foco no Cancelar. */
  onAberto?: () => void;
}

/**
 * Alerta de diálogo, no `Modal` nativo: título, mensagem, Cancelar (foco inicial) e o botão que
 * confirma. Com o `Modal` aberto o `BackHandler` não recebe o Voltar: ele chega pelo
 * `onRequestClose`. A documentação do Vega não diz se o `Modal` prende o foco, então quem o
 * prende é o `TVFocusGuideView`.
 */
export function DialogoAlerta({
  visivel,
  onCancelar,
  onAberto,
  ...resto
}: Props) {
  return (
    <Modal
      visible={visivel}
      transparent
      onRequestClose={onCancelar}
      onShow={onAberto}>
      <Conteudo {...resto} onCancelar={onCancelar} />
    </Modal>
  );
}

/** Só monta com o diálogo aberto; o surgir esconde as camadas até o nativo assumir o foco. */
function Conteudo({
  titulo,
  mensagem,
  confirmar,
  onConfirmar,
  onCancelar,
}: Omit<Props, 'visivel' | 'onAberto'>) {
  const entrada = useDeslize(true);
  return (
    <Animated.View style={[estilos.tela, {opacity: entrada}]}>
      <View
        role="alertdialog"
        aria-modal
        aria-label={`${titulo} ${mensagem}`}
        style={estilos.caixa}>
        <Text style={estilos.titulo}>{titulo}</Text>
        <Text style={estilos.mensagem}>{mensagem}</Text>
        <TVFocusGuideView
          trapFocusUp
          trapFocusDown
          trapFocusLeft
          trapFocusRight
          style={estilos.botoes}>
          <BotaoFoco
            foco={FOCO_CANCELAR}
            rotulo="Cancelar"
            claro
            hasTVPreferredFocus
            onPress={onCancelar}
            testID="dialogo-cancelar"
          />
          <BotaoFoco
            foco={FOCO_CONFIRMAR}
            rotulo={confirmar}
            claro
            onPress={onConfirmar}
            testID="dialogo-confirmar"
          />
        </TVFocusGuideView>
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  tela: {
    width: geo.tela.w,
    height: geo.tela.h,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cor.veu,
  },
  caixa: {
    width: geo.dialogo.w,
    padding: geo.dialogo.padding,
    backgroundColor: cor.painel,
  },
  titulo: {
    ...tipo.titulo,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
  },
  mensagem: {
    ...tipo.menuTitulo,
    fontFamily: fonte.media,
    color: cor.repouso,
    marginTop: geo.dialogo.vaoMensagem,
    includeFontPadding: false,
  },
  /** O recuo do botão sai da conta: o rótulo do último alinha com a margem da caixa. */
  botoes: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    columnGap: geo.dialogo.entreBotoes,
    marginTop: geo.dialogo.vaoBotoes,
    marginRight: -geo.navItem.padding,
  },
});
