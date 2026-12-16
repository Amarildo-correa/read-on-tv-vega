import React, {
  memo,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  findNodeHandle,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  TVFocusGuideView,
  useTVEventHandler,
} from '@amazon-devices/react-native-kepler';
import {Camadas} from './Camadas';
import {focoDoDestino} from './ColunaNavegacao';
import {Icone} from './Icone';
import {useBotao} from '../app/botao';
import {useLido, useValor, type Valor} from '../app/entrada';
import {ContextoFoco} from '../app/foco';
import {
  aplicar,
  CASAS_FAIXA,
  COLUNAS,
  descreverTexto,
  ehVariante,
  grade,
  posicaoDe,
  teclaVariante,
  VARIANTES,
  type Modo,
  type Tecla as TeclaDados,
} from '../domain/busca';
import {NAV} from '../domain/catalogo';
import {cor, duracao, escala, fonte, geo, tipo} from '../theme/tokens';

/** Posição do destino Busca na coluna de navegação. */
const INDICE_BUSCA = NAV.findIndex((n) => n.id === 'busca');

/** Id de uma tecla no controle de foco. */
export const focoDaTecla = (id: string): string => `tecla:${id}`;

/** A tecla com a faixa de variantes aberta. */
interface Ativa {
  id: string;
  letra: string;
}

interface PropsTecla {
  tecla: TeclaDados;
  onTecla: (tecla: TeclaDados) => void;
  onFocar: (tecla: TeclaDados) => void;
  onSair: () => void;
  /** Tag da 1ª casa da faixa, que o ↑ das letras com variantes alcança. */
  acima?: number;
  /** Casa da faixa sem uso: não ocupa lugar nem recebe foco. */
  desativada?: boolean;
}

/**
 * Uma tecla: duas camadas, e o nativo alterna entre elas (som e visual) sem o React. Em
 * repouso a letra é cinza; em foco, amarela e sublinhada. Os comandos (ESPAÇO, LIMPAR,
 * PESQUISAR) têm fundo. O OK age na hora, sem o atraso de `useConfirmacao`: digitar tem de
 * acompanhar o dedo.
 */
const Tecla = memo(function TeclaBusca({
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
    return tecla.rotulo === '' && tecla.acao.tipo === 'apagar' ? (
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
      testID={`tecla-${tecla.id}`}
      focusable={!desativada}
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

interface PropsGrade {
  modo: Modo;
  /** Tag da 1ª casa da faixa: as letras com variantes mandam o ↑ para ela. */
  acima?: number;
  onTecla: (tecla: TeclaDados) => void;
  onFocar: (tecla: TeclaDados) => void;
  onSair: () => void;
}

/** Só redesenha quando o modo troca (letras ↔ números), nunca ao digitar. */
const Grade = memo(function GradeBusca({
  modo,
  acima,
  onTecla,
  onFocar,
  onSair,
}: PropsGrade) {
  return (
    <View role="group" aria-label="Teclado">
      {grade(modo).map((linha, l) => (
        <View key={l} style={estilos.linha}>
          {linha.map((tecla, c) =>
            tecla ? (
              <Tecla
                key={tecla.id}
                tecla={tecla}
                onTecla={onTecla}
                onFocar={onFocar}
                onSair={onSair}
                acima={
                  modo === 'letras' &&
                  tecla.acao.tipo === 'char' &&
                  VARIANTES[tecla.acao.valor]
                    ? acima
                    : undefined
                }
              />
            ) : (
              <View key={`v${c}`} style={estilos.vazio} />
            ),
          )}
        </View>
      ))}
    </View>
  );
});

/** Tag de um focável registrado no controle, ou undefined. */
function tagDe(controle: React.ContextType<typeof ContextoFoco>, id: string) {
  const no = controle?.no(id);
  return (no && findNodeHandle(no)) || undefined;
}

interface PropsFaixa {
  faixa: Valor<Ativa | null>;
  onTecla: (tecla: TeclaDados) => void;
  onFocar: (tecla: TeclaDados) => void;
  onSair: () => void;
}

const CASAS = Array.from({length: CASAS_FAIXA}, (_, i) => i);

/**
 * As variantes acentuadas da letra em foco, numa faixa sobre ela (como no YouTube): ↑ entra,
 * ←/→ andam, o OK digita. O guia prende o foco nela, e as saídas são do código (`aoEvento`
 * da tela), porque a faixa cobre teclas da linha de cima e o foco por geometria saltava para
 * elas. As casas ficam sempre montadas (montar à vista mostraria as duas camadas por um
 * instante); as que não servem à letra não ocupam lugar nem recebem foco, e a faixa some sem
 * a letra.
 */
const Faixa = memo(function FaixaBusca({
  faixa,
  onTecla,
  onFocar,
  onSair,
}: PropsFaixa) {
  const ativa = useLido(faixa);
  const variantes = ativa ? VARIANTES[ativa.letra] ?? [] : [];
  const {linha, coluna} = ativa ? posicaoDe(ativa.id) : {linha: 0, coluna: 0};
  return (
    <TVFocusGuideView
      trapFocusUp
      trapFocusDown
      trapFocusLeft
      trapFocusRight
      pointerEvents={ativa ? 'auto' : 'none'}
      style={[
        estilos.faixa,
        {
          left: coluna * geo.busca.tecla.w,
          top: (linha - 1) * geo.busca.tecla.h,
          width: variantes.length * geo.busca.tecla.w,
          opacity: ativa ? 1 : 0,
        },
      ]}>
      {CASAS.map((i) => (
        <Tecla
          key={i}
          tecla={teclaVariante(i, variantes[i])}
          onTecla={onTecla}
          onFocar={onFocar}
          onSair={onSair}
          desativada={i >= variantes.length}
        />
      ))}
    </TVFocusGuideView>
  );
});

/** O texto digitado, no tamanho de título, no topo; é o que muda a cada tecla. */
const Visor = memo(function VisorBusca({entrada}: {entrada: Valor<string>}) {
  const texto = useLido(entrada);
  return (
    <View
      accessible
      aria-label={descreverTexto(texto)}
      aria-live="polite"
      style={estilos.visor}
      testID="busca-texto">
      <Text
        style={[estilos.texto, texto === '' ? estilos.dica : null]}
        numberOfLines={1}
        ellipsizeMode="head">
        {texto === '' ? 'Pesquisar' : texto}
      </Text>
    </View>
  );
});

interface Props {
  /** OK em PESQUISAR: mostra o recado (não há busca de verdade). */
  onAviso: (texto: string) => void;
  /** Uma tecla recebeu o foco. Tem de ser estável. */
  onFocar?: () => void;
}

/**
 * Busca: o texto digitado em tamanho de título no topo e, abaixo, o teclado. O teclado é do
 * app (não o nativo do Vega): o foco direcional anda pela grade e o OK digita. O texto e a
 * faixa de variantes ficam em `Valor`s fora do React, e a tela só redesenha ao trocar de modo.
 */
export function TelaBusca({onAviso, onFocar}: Props) {
  const controle = useContext(ContextoFoco);
  const entrada = useValor('');
  const faixa = useValor<Ativa | null>(null);
  const [modo, setModo] = useState<Modo>('letras');
  const [acima, setAcima] = useState<number | undefined>();
  /** A faixa fecha um instante depois de o foco sair das teclas, se nenhuma outra o receber. */
  const saida = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** A tecla com o foco agora (a última a recebê-lo): decide a saída da faixa. */
  const atual = useRef<string | null>(null);
  /** O Vega entrega cada tecla duas vezes: eventos iguais em sequência curta valem um. */
  const ultima = useRef({tipo: '', quando: 0});
  /** Depois de digitar uma variante o foco volta à letra, mas a faixa não reabre. */
  const calada = useRef(false);

  useEffect(() => {
    setAcima(tagDe(controle, focoDaTecla('v0')));
    return () => {
      if (saida.current) {
        clearTimeout(saida.current);
      }
    };
  }, [controle]);

  const aoFocar = useCallback(
    (tecla: TeclaDados) => {
      if (saida.current) {
        clearTimeout(saida.current);
        saida.current = null;
      }
      onFocar?.();
      atual.current = tecla.id;
      if (ehVariante(tecla.id)) {
        return;
      }
      const letra = tecla.acao.tipo === 'char' ? tecla.acao.valor : '';
      const abre = VARIANTES[letra] !== undefined && !calada.current;
      calada.current = false;
      faixa.definir(abre ? {id: tecla.id, letra} : null);
    },
    [faixa, onFocar],
  );

  const aoSair = useCallback(() => {
    if (saida.current) {
      clearTimeout(saida.current);
    }
    saida.current = setTimeout(() => {
      saida.current = null;
      atual.current = null;
      faixa.definir(null);
    }, duracao.trocaFoco);
  }, [faixa]);

  const aoTecla = useCallback(
    (tecla: TeclaDados) => {
      const {acao} = tecla;
      const aberta = faixa.ler();
      if (acao.tipo === 'modo') {
        setModo((m) => (m === 'letras' ? 'numeros' : 'letras'));
      } else if (acao.tipo === 'pesquisar') {
        onAviso('A busca ainda não está disponível.');
      } else {
        entrada.definir(aplicar(entrada.ler(), acao));
      }
      if (aberta) {
        faixa.definir(null);
        if (ehVariante(tecla.id)) {
          calada.current = true;
          controle?.pedir(focoDaTecla(aberta.id));
        }
      }
    },
    [entrada, faixa, controle, onAviso],
  );

  /**
   * As saídas da faixa, na tecla apertada: ↑ vai à tecla acima da letra de origem, ↓ volta a
   * ela, ← na 1ª casa vai à tecla antes dela (na 1ª coluna, ao botão Busca da navegação) e →
   * na última vai à tecla depois dela (ou, se o vazio da grade a impede, à da linha vizinha: do U ao
   * &123). Onde não há tecla, o guia segura o foco na faixa.
   */
  const aoEvento = useCallback(
    (evt: {eventType: string; eventKeyAction?: number}) => {
      const aberta = faixa.ler();
      const casa = atual.current;
      if (evt.eventKeyAction !== 0 || !aberta || !casa || !ehVariante(casa)) {
        return;
      }
      const agora = Date.now();
      if (
        evt.eventType === ultima.current.tipo &&
        agora - ultima.current.quando < 120
      ) {
        return;
      }
      ultima.current = {tipo: evt.eventType, quando: agora};
      const {linha, coluna} = posicaoDe(aberta.id);
      const casas = VARIANTES[aberta.letra].length;
      const indice = Number(casa.slice(1));
      let alvo: string | null = null;
      if (evt.eventType === 'up' && linha > 0) {
        alvo = focoDaTecla(`${linha - 1}-${coluna}`);
      } else if (evt.eventType === 'down') {
        alvo = focoDaTecla(aberta.id);
      } else if (evt.eventType === 'left' && indice === 0) {
        alvo =
          coluna > 0
            ? focoDaTecla(`${linha}-${coluna - 1}`)
            : focoDoDestino(INDICE_BUSCA);
      } else if (evt.eventType === 'right' && indice === casas - 1) {
        // Sem tecla à direita na linha da letra (o U), vale a da linha de cima, e depois a de baixo.
        const linhas = grade('letras');
        const vizinha = [linha, linha - 1, linha + 1].find(
          (l) => linhas[l]?.[coluna + 1],
        );
        alvo =
          vizinha === undefined
            ? null
            : focoDaTecla(`${vizinha}-${coluna + 1}`);
      }
      if (alvo) {
        controle?.pedir(alvo);
      }
    },
    [faixa, controle],
  );
  useTVEventHandler(aoEvento);

  return (
    <View style={estilos.tela}>
      <Visor entrada={entrada} />
      <View style={estilos.teclado}>
        <Grade
          modo={modo}
          acima={acima}
          onTecla={aoTecla}
          onFocar={aoFocar}
          onSair={aoSair}
        />
        <Faixa
          faixa={faixa}
          onTecla={aoTecla}
          onFocar={aoFocar}
          onSair={aoSair}
        />
      </View>
    </View>
  );
}

const LARGURA_TECLADO = geo.busca.tecla.w * COLUNAS;

const estilos = StyleSheet.create({
  tela: {flex: 1},
  visor: {
    position: 'absolute',
    left: geo.tela_destino.tituloX,
    right: geo.margemX,
    top: geo.margemY,
  },
  texto: {
    ...tipo.telaTitulo,
    fontFamily: fonte.negrito,
    color: cor.tinta,
    includeFontPadding: false,
  },
  dica: {color: cor.cinzaEscuro},
  teclado: {
    width: LARGURA_TECLADO,
    marginLeft: geo.tela_destino.tituloX,
    marginTop: geo.busca.tecladoY,
  },
  linha: {flexDirection: 'row', height: geo.busca.tecla.h},
  vazio: {width: geo.busca.tecla.w, height: geo.busca.tecla.h},
  celula: {
    height: geo.busca.tecla.h,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  camadas: {flex: 1},
  pilula: {
    height: geo.busca.pilula.h,
    marginRight: geo.busca.pilula.vao,
    backgroundColor: cor.neutro,
    overflow: 'hidden',
  },
  conteudo: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  letra: {
    fontSize: geo.busca.letra,
    fontFamily: fonte.semi,
    includeFontPadding: false,
  },
  palavra: {fontSize: geo.busca.letra * 0.7, letterSpacing: geo.traco / 3},
  sublinhado: {
    textDecorationLine: 'underline',
    textDecorationColor: cor.foco,
    textDecorationStyle: 'solid',
  },
  faixa: {
    position: 'absolute',
    height: geo.busca.tecla.h,
    flexDirection: 'row',
    backgroundColor: cor.painel,
  },
});
