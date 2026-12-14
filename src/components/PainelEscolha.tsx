import React from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {Camadas} from './Camadas';
import {Icone} from './Icone';
import {PainelLateral} from './PainelLateral';
import {Sublinhado} from './Sublinhado';
import {useBotao} from '../app/botao';
import {useConfirmacao} from '../app/confirmacao';
import type {Ajuste} from '../domain/tipos';
import {cor, escala, fonte, geo, tipo} from '../theme/tokens';

/** Id da opção no controle de foco. */
export const focoDaOpcao = (ajuste: string, opcao: string): string =>
  `opcao:${ajuste}:${opcao}`;

interface PropsOpcao {
  id: string;
  rotulo: string;
  marcada: boolean;
  onPress: () => void;
  onFocus: () => void;
  testID: string;
}

function Opcao({id, rotulo, marcada, onPress, onFocus, testID}: PropsOpcao) {
  const botao = useBotao(id, escala.pressBotao, {onFocus});
  const confirmar = useConfirmacao();

  const desenhar = (emFoco: boolean) => {
    const tom = emFoco ? cor.foco : marcada ? cor.tinta : cor.repouso;
    return (
      <>
        <View style={estilos.texto}>
          <Sublinhado emFoco={emFoco}>
            <Text style={[estilos.rotulo, {color: tom}]}>{rotulo}</Text>
          </Sublinhado>
        </View>
        {marcada ? (
          <Icone nome="check" tamanho={geo.navItem.icone} cor={tom} />
        ) : null}
      </>
    );
  };

  return (
    <Pressable
      {...botao.props}
      role="radio"
      aria-checked={marcada}
      aria-label={rotulo}
      testID={testID}
      onPress={() => confirmar(onPress)}>
      <Animated.View style={[estilos.item, botao.estilo]}>
        <Camadas
          destaque={botao.destaque}
          repouso={botao.repouso}
          estilo={estilos.conteudo}
          desenhar={desenhar}
        />
      </Animated.View>
    </Pressable>
  );
}

interface Props {
  ajuste: Ajuste;
  /** Id da opção que vale agora. */
  marcada: string;
  aberto: boolean;
  onEscolher: (opcao: string) => void;
  onFocar: () => void;
  onFechado: () => void;
}

/**
 * As opções de um ajuste, num `PainelLateral`: o OK marca a opção e o painel continua aberto;
 * ← e Voltar o fecham. No item, abre pelo OK ou pelo →. O foco entra na opção marcada, levado pelo Início.
 */
export function PainelEscolha({
  ajuste,
  marcada,
  aberto,
  onEscolher,
  onFocar,
  onFechado,
}: Props) {
  return (
    <PainelLateral aberto={aberto} onFechado={onFechado}>
      <View style={estilos.lista} role="radiogroup">
        <Text style={estilos.titulo}>{ajuste.rotulo}</Text>
        {ajuste.opcoes.map((o) => (
          <Opcao
            key={o.id}
            id={focoDaOpcao(ajuste.id, o.id)}
            rotulo={o.rotulo}
            marcada={o.id === marcada}
            onPress={() => onEscolher(o.id)}
            onFocus={onFocar}
            testID={`opcao-${o.id}`}
          />
        ))}
      </View>
    </PainelLateral>
  );
}

const estilos = StyleSheet.create({
  lista: {
    position: 'absolute',
    left: 0,
    top: geo.menuContexto.topo,
    width: geo.menuContexto.item.w,
    rowGap: geo.menuContexto.item.passo - geo.menuContexto.item.h,
  },
  titulo: {
    ...tipo.menuTitulo,
    fontFamily: fonte.semi,
    color: cor.cinzaEscuro,
    marginLeft: geo.navItem.padding,
    includeFontPadding: false,
  },
  item: {height: geo.menuContexto.item.h},
  conteudo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: geo.navItem.padding,
  },
  texto: {flex: 1},
  rotulo: {
    ...tipo.ajuste,
    fontFamily: fonte.semi,
    includeFontPadding: false,
  },
});
