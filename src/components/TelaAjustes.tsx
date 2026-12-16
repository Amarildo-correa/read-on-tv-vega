import React, {
  memo,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {BotaoFoco} from './BotaoFoco';
import {Rolagem} from './Rolagem';
import {CartaoQr} from './CartaoQr';
import {useEscolhaAdiada} from '../app/escolha';
import {ContextoFoco} from '../app/foco';
import {Cobertura} from './Cobertura';
import {EsqueletoOpcoes, EsqueletoPagina} from './Esqueletos';
import {valorDe, type Escolhas, type MemoriaAjustes} from '../domain/ajustes';
import {VERSAO} from '../domain/catalogo';
import {
  codigoDiagnostico,
  descreverCarga,
  preencher,
} from '../domain/diagnostico';
import type {Ajuste} from '../domain/tipos';
import {feedsQueFalharam} from '../services/agenciaBrasil';
import {gravarEscolhas} from '../services/preferencias';
import {cor, duracao, fonte, geo, tipo} from '../theme/tokens';

/** Ids no controle de foco. */
export const focoDoAjuste = (id: string): string => `ajuste:${id}`;
export const focoDaOpcao = (ajuste: string, opcao: string): string =>
  `opcao:${ajuste}:${opcao}`;
export const focoDaBarra = (ajuste: string): string => `barra:${ajuste}`;

/**
 * Onde o foco entra na coluna da direita: a opção marcada; num item só de leitura, a barra de
 * rolagem, se a página não couber; senão fica no próprio ajuste.
 */
export function entradaDe(
  a: Ajuste,
  escolhas: Escolhas,
  rolavel: boolean,
): string {
  const marcada = valorDe(a, escolhas);
  if (marcada) {
    return focoDaOpcao(a.id, marcada);
  }
  return a.info && rolavel ? focoDaBarra(a.id) : focoDoAjuste(a.id);
}

type Guia = React.ComponentRef<typeof TVFocusGuideView>;

/** Aponta o guia para um focável: o foco que chega de fora entra por ele. */
function useDestino(id: string) {
  const foco = useContext(ContextoFoco);
  const guia = useRef<Guia>(null);
  useEffect(() => {
    const apontar = () => {
      const no = foco?.no(id);
      guia.current?.setDestinations?.(no ? [no] : []);
    };
    apontar();
    return foco?.ouvirNos((mudou) => {
      if (mudou === id) {
        apontar();
      }
    });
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
 * monta quando o foco assenta; até lá há o esqueleto. OK ou → levam à opção marcada; ← e Voltar
 * voltam. O estado fica aqui, para o Início não redesenhar. O ajuste escolhido fica sempre
 * ativado; sair para outro destino o devolve ao primeiro.
 */
export function TelaAjustes({titulo, ajustes, memoria, onFocar}: Props) {
  const foco = useContext(ContextoFoco);
  const [escolhas, setEscolhas] = useState(memoria.escolhas);
  const {vista, aplicada, pronta, escolher, aplicarJa} = useEscolhaAdiada(
    memoria.ultimo,
    duracao.assentar,
  );
  const ajuste = ajustes[aplicada];
  const marcada = valorDe(ajuste, escolhas);
  const guiaLista = useDestino(focoDoAjuste(ajustes[vista].id));
  // Id do item só de leitura cuja página não cabe (tem barra de rolagem).
  const [rolavel, setRolavel] = useState('');
  const rolavelAtual = useRef(rolavel);
  rolavelAtual.current = rolavel;
  const guiaOpcoes = useDestino(
    entradaDe(ajuste, escolhas, rolavel === ajuste.id),
  );
  // Lido a cada desenho: a carga pode terminar com a tela aberta.
  const falhas = feedsQueFalharam();
  const valores = {
    codigo: codigoDiagnostico(VERSAO, falhas),
    carga: descreverCarga(falhas),
  };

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
      foco?.pedir(
        entradaDe(a, memoria.escolhas, rolavelAtual.current === a.id),
      );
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

  const aoRolavel = useCallback(
    (id: string, sim: boolean) =>
      setRolavel((atual) => (sim ? id : atual === id ? '' : atual)),
    [],
  );

  const escolherOpcao = useCallback(
    (id: string, opcao: string) => {
      memoria.escolhas = {...memoria.escolhas, [id]: opcao};
      setEscolhas(memoria.escolhas);
      // Depois da leitura, para não apagar o que ainda não entrou na memória.
      memoria.pronta.then(() => gravarEscolhas(memoria.escolhas));
    },
    [memoria],
  );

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
        {!pronta ? null : ajuste.info ? (
          // Só de leitura: uma página centrada que rola pela barra, o único focável.
          <View style={estilos.pagina}>
            <Rolagem
              key={ajuste.id}
              foco={focoDaBarra(ajuste.id)}
              onFocus={aoFocarOpcao}
              onRolavel={(sim) => aoRolavel(ajuste.id, sim)}
              estilo={estilos.preenche}
              conteudo={estilos.paginaConteudo}>
              <View style={estilos.coluna}>
                <Text style={estilos.pergunta}>{ajuste.titulo}</Text>
                <Text style={estilos.apoio}>{ajuste.apoio}</Text>
                {ajuste.qr && (
                  <View style={estilos.qr}>
                    <CartaoQr
                      url={preencher(ajuste.qr.url, valores)}
                      titulo={ajuste.qr.titulo}
                      legenda={ajuste.qr.legenda}
                      endereco={ajuste.qr.endereco}
                    />
                  </View>
                )}
                <View style={estilos.info}>
                  {ajuste.info.map((b) => (
                    <View key={b.rotulo}>
                      <Text style={estilos.infoRotulo}>{b.rotulo}</Text>
                      <Text
                        style={
                          b.destaque ? estilos.destaque : estilos.infoTexto
                        }>
                        {preencher(b.texto, valores)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </Rolagem>
          </View>
        ) : (
          <View style={estilos.conteudo}>
            <Text style={estilos.pergunta}>{ajuste.titulo}</Text>
            <Text style={estilos.apoio}>{ajuste.apoio}</Text>
            <View style={estilos.opcoes} role="radiogroup">
              {ajuste.opcoes.map((o) => (
                <Opcao
                  key={`${ajuste.id}:${o.id}`}
                  ajuste={ajuste.id}
                  id={o.id}
                  rotulo={o.rotulo}
                  marcada={o.id === marcada}
                  onFocar={aoFocarOpcao}
                  onEscolher={escolherOpcao}
                />
              ))}
            </View>
          </View>
        )}
        <View style={estilos.pagina} pointerEvents="none">
          <Cobertura chave={ajuste.id} pronto={pronta}>
            {ajustes[vista].info ? <EsqueletoPagina /> : <EsqueletoOpcoes />}
          </Cobertura>
        </View>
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
    right: geo.margemX,
    top: 0,
    bottom: 0,
  },
  conteudo: {
    position: 'absolute',
    left: 0,
    width: geo.ajustes.conteudo,
    top: geo.menuContexto.topo,
  },
  /** A rolagem ocupa a altura útil; o conteúdo começa na mesma altura das opções. */
  /**
   * Da divisória à borda da tela: a página fica centrada nesse espaço, e a barra de rolagem
   * na margem direita.
   */
  pagina: {
    position: 'absolute',
    left: geo.regua - geo.ajustes.recuo,
    right: -geo.margemX,
    top: 0,
    bottom: 0,
  },
  preenche: {flex: 1, marginRight: geo.margemX},
  /** Coluna centrada na área, texto à esquerda; se não couber, começa na área segura. */
  paginaConteudo: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: geo.margemY,
  },
  coluna: {width: geo.ajustes.conteudo},
  qr: {marginTop: geo.ajustes.vaoQr},
  pergunta: {
    ...tipo.titulo,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
  },
  apoio: {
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
  info: {
    marginTop: geo.ajustes.vaoQr,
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
  destaque: {
    ...tipo.codigo,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
  },
});
