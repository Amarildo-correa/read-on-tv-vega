import React, {memo} from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';
import {Camadas} from './Camadas';
import {Icone} from './Icone';
import {Sublinhado} from './Sublinhado';
import {useBotao} from '../app/botao';
import {useConfirmacao} from '../app/confirmacao';
import {valorDe, type Escolhas} from '../domain/ajustes';
import type {Ajuste, SecaoAjustes} from '../domain/tipos';
import {cor, escala, fonte, geo, tipo} from '../theme/tokens';

/** Id do ajuste no controle de foco. */
export const focoDoAjuste = (id: string): string => `ajuste:${id}`;

interface PropsItem {
  ajuste: Ajuste;
  /** Id da opção que vale: é o que muda no item. */
  valor: string;
  onAbrir: (ajuste: Ajuste) => void;
  onFocar: (id: string) => void;
}

/**
 * Um ajuste: ícone, nome e explicação à esquerda, valor à direita. O item inteiro é um foco
 * só. Só redesenha se o valor mudar (`memo`), e as camadas repetem apenas o que muda com o
 * foco: a explicação fica fora delas.
 */
function ItemBase({ajuste, valor, onAbrir, onFocar}: PropsItem) {
  const botao = useBotao(focoDoAjuste(ajuste.id), escala.press, {
    onFocus: () => onFocar(ajuste.id),
  });
  const confirmar = useConfirmacao();
  const rotuloValor = ajuste.opcoes.find((o) => o.id === valor)?.rotulo ?? '';

  const desenhar = (emFoco: boolean) => {
    const tom = emFoco ? cor.foco : cor.repouso;
    return (
      <>
        <Icone nome={ajuste.icone} tamanho={geo.navItem.icone} cor={tom} />
        <View style={estilos.texto}>
          <Sublinhado emFoco={emFoco}>
            <Text style={[estilos.rotulo, emFoco && estilos.emFoco]}>
              {ajuste.rotulo}
            </Text>
          </Sublinhado>
        </View>
        <Text style={[estilos.valor, {color: tom}]}>{rotuloValor}</Text>
        <Icone nome="avancar" tamanho={geo.navItem.icone} cor={tom} />
      </>
    );
  };

  return (
    <Pressable
      {...botao.props}
      role="button"
      aria-label={`${ajuste.rotulo}: ${rotuloValor}`}
      testID={`ajuste-${ajuste.id}`}
      onPress={() => confirmar(() => onAbrir(ajuste))}>
      <Animated.View style={[estilos.item, botao.estilo]}>
        <Camadas
          destaque={botao.destaque}
          repouso={botao.repouso}
          estilo={estilos.conteudo}
          desenhar={desenhar}
        />
        <Text style={estilos.apoio}>{ajuste.apoio}</Text>
      </Animated.View>
    </Pressable>
  );
}

const ItemAjuste = memo(ItemBase);

interface Props {
  titulo: string;
  secoes: SecaoAjustes[];
  escolhas: Escolhas;
  onAbrir: (ajuste: Ajuste) => void;
  onFocar: (id: string) => void;
}

/** Configurações: uma coluna de itens em seções (↑/↓ escolhem, OK abre as opções). */
export function TelaAjustes({
  titulo,
  secoes,
  escolhas,
  onAbrir,
  onFocar,
}: Props) {
  return (
    <View style={estilos.tela}>
      <Text style={estilos.titulo}>{titulo}</Text>
      <View style={estilos.lista}>
        {secoes.map((secao) => (
          <View key={secao.titulo} style={estilos.secao}>
            <Text style={estilos.tituloSecao}>{secao.titulo}</Text>
            {secao.ajustes.map((a) => (
              <ItemAjuste
                key={a.id}
                ajuste={a}
                valor={valorDe(a, escolhas)}
                onAbrir={onAbrir}
                onFocar={onFocar}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: {flex: 1},
  titulo: {
    ...tipo.telaTitulo,
    fontFamily: fonte.negrito,
    color: cor.tinta,
    position: 'absolute',
    left: geo.ajustes.padding,
    top: geo.margemY,
    includeFontPadding: false,
  },
  lista: {
    position: 'absolute',
    left: 0,
    top: geo.focoY,
    width: geo.ajustes.largura,
    rowGap: geo.ajustes.entreSecoes,
  },
  secao: {rowGap: geo.ajustes.vao},
  tituloSecao: {
    ...tipo.menuTitulo,
    fontFamily: fonte.semi,
    color: cor.cinzaEscuro,
    marginLeft: geo.ajustes.padding,
    includeFontPadding: false,
  },
  item: {height: geo.ajustes.item},
  conteudo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: geo.ajustes.padding,
  },
  /** A margem guarda o lugar da explicação, que é desenhada por fora das camadas. */
  texto: {
    flex: 1,
    marginLeft: geo.ajustes.vaoIcone,
    marginBottom: geo.ajustes.faixaApoio,
  },
  rotulo: {
    ...tipo.ajuste,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
  },
  emFoco: {color: cor.foco},
  apoio: {
    ...tipo.apoio,
    fontFamily: fonte.media,
    color: cor.suave,
    position: 'absolute',
    left: geo.ajustes.padding + geo.navItem.icone + geo.ajustes.vaoIcone,
    top: geo.ajustes.apoioY,
    includeFontPadding: false,
  },
  valor: {
    ...tipo.apoio,
    fontFamily: fonte.semi,
    marginRight: geo.ajustes.vaoControle,
    includeFontPadding: false,
  },
});
