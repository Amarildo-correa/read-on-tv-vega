import React, {memo} from 'react';
import {Animated, Pressable, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {Camadas} from '../Camadas';
import {Icone} from '../Icone';
import {estilos} from './estilos';
import {useBotao} from '../../app/botao';
import {FOCO_ATUALIZAR} from '../../app/buscaFoco';
import {cor, escala, geo} from '../../theme/tokens';

interface Props {
  onAtualizar: () => void;
  onFocar: () => void;
  onSair: () => void;
}

/**
 * Atualiza o histórico de voz: ele só muda quando a pessoa aperta aqui. É o 1º item alcançável
 * da Busca, na 1ª linha do mesmo grupo do teclado: o guia prende o foco nele e as saídas são da
 * navegação por código (`destinoDe`, com `ID_ATUALIZAR`).
 */
export const Atualizar = memo(function AtualizarHistorico({
  onAtualizar,
  onFocar,
  onSair,
}: Props) {
  const botao = useBotao(FOCO_ATUALIZAR, escala.pressBotao, {
    onFocus: onFocar,
    onBlur: onSair,
  });
  return (
    <TVFocusGuideView
      trapFocusUp
      trapFocusDown
      trapFocusLeft
      trapFocusRight
      style={estilos.guiaAtualizar}>
      <Pressable
        {...botao.props}
        focusable
        role="button"
        aria-label="Atualizar histórico"
        accessibilityHint="Mostra os textos mais novos no histórico de pesquisa."
        testID="busca-atualizar"
        onPress={onAtualizar}>
        <Animated.View style={[estilos.atualizar, botao.estilo]}>
          <Camadas
            destaque={botao.destaque}
            repouso={botao.repouso}
            estilo={estilos.conteudoAtualizar}
            desenhar={(emFoco) => {
              const cx = emFoco ? cor.foco : cor.repouso;
              return (
                <>
                  <View>
                    <Icone
                      nome="atualizar"
                      tamanho={geo.busca.atualizar.icone}
                      cor={cx}
                    />
                  </View>
                  <Text
                    style={[
                      estilos.textoAtualizar,
                      {color: cx},
                      emFoco ? estilos.sublinhado : null,
                    ]}
                    numberOfLines={1}>
                    Atualizar
                  </Text>
                </>
              );
            }}
          />
        </Animated.View>
      </Pressable>
    </TVFocusGuideView>
  );
});
