import React, {
  memo,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {BotaoFoco} from './BotaoFoco';
import {useEscolhaAdiada} from '../app/escolha';
import {ContextoFoco} from '../app/foco';
import {usePisca} from '../app/pisca';
import {
  escolhaDe,
  marcadasDe,
  valorDe,
  type Escolhas,
  type MemoriaAjustes,
} from '../domain/ajustes';
import type {Ajuste} from '../domain/tipos';
import {gravarEscolhas} from '../services/preferencias';
import {cor, duracao, fonte, geo, tipo} from '../theme/tokens';

/** Ids no controle de foco. */
export const focoDoAjuste = (id: string): string => `ajuste:${id}`;
export const focoDaOpcao = (ajuste: string, opcao: string): string =>
  `opcao:${ajuste}:${opcao}`;

/** Opção por onde o foco entra: a marcada ou, na escolha múltipla, a 1ª; '' sem opções. */
const entradaDe = (ajuste: Ajuste, escolhas: Escolhas): string =>
  ajuste.multipla ? ajuste.opcoes[0]?.id ?? '' : valorDe(ajuste, escolhas);

type Guia = React.ComponentRef<typeof TVFocusGuideView>;

/** Aponta o guia para um focável: o foco que chega de fora entra por ele. */
function useDestino(id: string) {
  const foco = useContext(ContextoFoco);
  const guia = useRef<Guia>(null);
  useEffect(() => {
    const no = foco?.no(id);
    guia.current?.setDestinations?.(no ? [no] : []);
  }, [foco, id]);
  return guia;
}

interface PropsItem {
  indice: number;
  id: string;
  rotulo: string;
  ativo: boolean;
  onFocar: (indice: number) => void;
  onEntrar: (indice: number) => void;
}

const Item = memo(function ItemLista(p: PropsItem) {
  return (
    <BotaoFoco
      foco={focoDoAjuste(p.id)}
      rotulo={p.rotulo}
      ativo={p.ativo}
      onFocus={() => p.onFocar(p.indice)}
      onPress={() => p.onEntrar(p.indice)}
      testID={`ajuste-${p.id}`}
    />
  );
});

interface PropsOpcao {
  ajuste: string;
  id: string;
  rotulo: string;
  marcada: boolean;
  multipla?: boolean;
  onFocar: () => void;
  onEscolher: (ajuste: string, opcao: string) => void;
}

/** Em repouso todas em `tinta`, sem traço: a marcada se distingue só pelo check. */
const Opcao = memo(function OpcaoLista(p: PropsOpcao) {
  return (
    <BotaoFoco
      foco={focoDaOpcao(p.ajuste, p.id)}
      rotulo={p.rotulo}
      marcado={p.marcada}
      multipla={p.multipla}
      claro
      onFocus={p.onFocar}
      onPress={() => p.onEscolher(p.ajuste, p.id)}
      testID={`opcao-${p.id}`}
    />
  );
});

interface Props {
  titulo: string;
  ajustes: Ajuste[];
  memoria: MemoriaAjustes;
  /** Um focável da tela recebeu o foco. Tem de ser estável. */
  onFocar: () => void;
}

/**
 * Configurações em duas colunas: os ajustes à esquerda e, à direita, o título, a explicação
 * e as opções do ajuste focado. Como nas abas, focar já escolhe o que se vê, o conteúdo só
 * monta quando o foco assenta, e entra piscando. OK ou → levam à opção marcada; ← e Voltar
 * voltam. O estado fica aqui, para o Início não redesenhar. O ajuste escolhido fica sempre
 * ativado; sair para outro destino o devolve ao primeiro.
 */
export function TelaAjustes({titulo, ajustes, memoria, onFocar}: Props) {
  const foco = useContext(ContextoFoco);
  const [escolhas, setEscolhas] = useState(memoria.escolhas);
  const {vista, aplicada, escolher, aplicarJa} = useEscolhaAdiada(
    memoria.ultimo,
    duracao.assentar,
  );
  const ajuste = ajustes[aplicada];
  const marcadas = ajuste.multipla
    ? marcadasDe(ajuste, escolhas)
    : [valorDe(ajuste, escolhas)];
  const pisca = usePisca(ajuste.id);
  const guiaLista = useDestino(focoDoAjuste(ajustes[vista].id));
  const guiaOpcoes = useDestino(
    focoDaOpcao(ajuste.id, entradaDe(ajuste, escolhas)),
  );

  // Tela aberta antes de a leitura das escolhas salvas terminar.
  useEffect(() => {
    let montada = true;
    const vistas = memoria.escolhas;
    memoria.pronta.then(() => {
      if (montada && memoria.escolhas !== vistas) {
        setEscolhas(memoria.escolhas);
      }
    });
    return () => {
      montada = false;
    };
  }, [memoria]);

  // Sair de Configurações desmonta a tela: a posição não é guardada.
  useEffect(() => () => memoria.recomecar(), [memoria]);

  const focarMarcada = useCallback(
    (indice: number) => {
      const a = ajustes[indice];
      const entrada = entradaDe(a, memoria.escolhas);
      // Item só de leitura: o foco fica (ou volta para) a lista.
      foco?.pedir(entrada ? focoDaOpcao(a.id, entrada) : focoDoAjuste(a.id));
    },
    [ajustes, foco, memoria],
  );

  const aoFocarItem = useCallback(
    (indice: number) => {
      memoria.ultimo = indice;
      memoria.naOpcao = false;
      escolher(indice);
      onFocar();
    },
    [memoria, escolher, onFocar],
  );

  const entrar = useCallback(
    (indice: number) => {
      aplicarJa();
      focarMarcada(indice);
    },
    [aplicarJa, focarMarcada],
  );

  const aoFocarOpcao = useCallback(() => {
    memoria.naOpcao = true;
    onFocar();
    // → antes de o foco assentar: estas opções ainda são do ajuste anterior.
    if (aplicarJa()) {
      focarMarcada(memoria.ultimo);
    }
  }, [memoria, onFocar, aplicarJa, focarMarcada]);

  const escolherOpcao = useCallback(
    (id: string, opcao: string) => {
      const a = ajustes.find((item) => item.id === id)!;
      memoria.escolhas = {
        ...memoria.escolhas,
        [id]: escolhaDe(a, memoria.escolhas, opcao),
      };
      setEscolhas(memoria.escolhas);
      // Depois da leitura, para não apagar o que ainda não entrou na memória.
      memoria.pronta.then(() => gravarEscolhas(memoria.escolhas));
    },
    [ajustes, memoria],
  );

  const opcao = (o: Ajuste['opcoes'][number]) => (
    <Opcao
      key={`${ajuste.id}:${o.id}`}
      ajuste={ajuste.id}
      id={o.id}
      rotulo={o.rotulo}
      marcada={marcadas.indexOf(o.id) !== -1}
      multipla={ajuste.multipla}
      onFocar={aoFocarOpcao}
      onEscolher={escolherOpcao}
    />
  );
  const metade = Math.ceil(ajuste.opcoes.length / 2);

  return (
    <View style={estilos.tela}>
      <Text style={estilos.titulo}>{titulo}</Text>
      <TVFocusGuideView ref={guiaLista} style={estilos.lista}>
        <View style={estilos.itens}>
          {ajustes.map((a, i) => (
            <Item
              key={a.id}
              indice={i}
              id={a.id}
              rotulo={a.rotulo}
              ativo={i === vista}
              onFocar={aoFocarItem}
              onEntrar={entrar}
            />
          ))}
        </View>
      </TVFocusGuideView>
      <View style={estilos.divisoria} />
      <TVFocusGuideView ref={guiaOpcoes} style={estilos.direita}>
        <Animated.View style={[estilos.conteudo, {opacity: pisca}]}>
          <Text style={estilos.pergunta}>{ajuste.titulo}</Text>
          <Text style={estilos.apoio}>{ajuste.apoio}</Text>
          {ajuste.info ? (
            <View style={estilos.info}>
              {ajuste.info.map((b) => (
                <View key={b.rotulo}>
                  <Text style={estilos.infoRotulo}>{b.rotulo}</Text>
                  <Text style={estilos.infoTexto}>{b.texto}</Text>
                </View>
              ))}
            </View>
          ) : ajuste.multipla ? (
            <View style={estilos.grade}>
              <View style={estilos.colunaGrade}>
                {ajuste.opcoes.slice(0, metade).map(opcao)}
              </View>
              <View style={estilos.colunaGrade}>
                {ajuste.opcoes.slice(metade).map(opcao)}
              </View>
            </View>
          ) : (
            <View style={estilos.opcoes} role="radiogroup">
              {ajuste.opcoes.map(opcao)}
            </View>
          )}
        </Animated.View>
      </TVFocusGuideView>
    </View>
  );
}

/** Mesmo passo entre os botões da coluna de navegação. */
const vaoBotoes = geo.menuContexto.item.passo - geo.menuContexto.item.h;

const estilos = StyleSheet.create({
  tela: {flex: 1},
  titulo: {
    ...tipo.telaTitulo,
    fontFamily: fonte.negrito,
    color: cor.tinta,
    position: 'absolute',
    left: geo.navItem.padding,
    top: geo.margemY,
    includeFontPadding: false,
  },
  lista: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: geo.ajustes.lista,
  },
  /** Na altura dos itens da coluna de navegação. */
  itens: {
    position: 'absolute',
    left: 0,
    top: geo.menuContexto.topo,
    alignItems: 'flex-start',
    rowGap: vaoBotoes,
  },
  divisoria: {
    position: 'absolute',
    left: geo.ajustes.lista,
    top: 0,
    bottom: 0,
    width: geo.regua,
    backgroundColor: cor.divisoria,
  },
  direita: {
    position: 'absolute',
    left: geo.ajustes.lista + geo.ajustes.recuo,
    top: 0,
    bottom: 0,
    width: geo.ajustes.direita,
  },
  conteudo: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: geo.menuContexto.topo,
  },
  pergunta: {
    maxWidth: geo.ajustes.conteudo,
    ...tipo.titulo,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
  },
  apoio: {
    maxWidth: geo.ajustes.conteudo,
    ...tipo.apoio,
    fontFamily: fonte.media,
    color: cor.suave,
    marginTop: geo.ajustes.vaoApoio,
    includeFontPadding: false,
  },
  opcoes: {
    marginTop: geo.ajustes.vaoOpcoes,
    // Da largura da maior opção; as outras esticam até ela.
    alignSelf: 'flex-start',
    rowGap: geo.ajustes.entreOpcoes,
  },
  /** Muitas opções: duas colunas, no passo dos botões para caberem na tela. */
  grade: {
    marginTop: geo.ajustes.vaoOpcoes,
    flexDirection: 'row',
    alignSelf: 'flex-start',
    columnGap: geo.ajustes.entreColunas,
  },
  colunaGrade: {rowGap: vaoBotoes},
  info: {
    marginTop: geo.ajustes.vaoOpcoes,
    maxWidth: geo.ajustes.conteudo,
    rowGap: geo.ajustes.entreBlocos,
  },
  infoRotulo: {
    ...tipo.apoio,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
  },
  infoTexto: {
    ...tipo.apoio,
    fontFamily: fonte.media,
    color: cor.suave,
    includeFontPadding: false,
  },
});
