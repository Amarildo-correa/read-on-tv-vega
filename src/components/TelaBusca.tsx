import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {findNodeHandle, View} from 'react-native';
import {useTVEventHandler} from '@amazon-devices/react-native-kepler';
import {Atualizar} from './busca/Atualizar';
import {Faixa} from './busca/Faixa';
import {Grade} from './busca/Grade';
import {Historico} from './busca/Historico';
import {Resultados} from './busca/Resultados';
import {estilos} from './busca/estilos';
import {Visor} from './busca/Visor';
import {useValor} from '../app/entrada';
import type {BuscaPedida} from '../app/pedidos';
import {ContextoFoco} from '../app/foco';
import {
  destinoDe,
  FOCO_ATUALIZAR,
  ID_ATUALIZAR,
  focoDaTecla,
  focoDoHistorico,
  precisaDeCodigo,
  type Ativa,
  type Saidas,
} from '../app/buscaFoco';
import {
  aplicar,
  ehVariante,
  VARIANTES,
  type Direcao,
  type Modo,
  type Tecla as TeclaDados,
} from '../domain/busca';
import {TEXTO_SEM_HISTORICO, type ItemHistorico} from '../domain/historico';
import type {CartaoVisao} from '../domain/tipos';
import {buscarHistorico} from '../services/historicoVoz';
import {duracao} from '../theme/tokens';

/** Sem saídas declaradas, as bordas do teclado prendem o foco. */
const SEM_SAIDAS: Saidas = {};

/** Teclas do direcional que a navegação por código trata. */
const DIRECAO: Record<string, Direcao | undefined> = {
  up: 'cima',
  down: 'baixo',
  left: 'esquerda',
  right: 'direita',
};

/** O Vega entrega cada tecla duas vezes: eventos iguais dentro desta janela valem um. */
const DEDUPE_MS = 120;

interface Props {
  /** Mostra um recado. */
  onAviso: (texto: string) => void;
  /** Uma tecla recebeu o foco. Tem de ser estável. */
  onFocar?: () => void;
  /**
   * Para onde cada borda do teclado leva (ids do controle de foco). Tem de ser estável. Item
   * novo em volta do teclado: uma entrada aqui, sem mexer na tela.
   */
  saidas?: Saidas;
  /** OK em PESQUISAR, com o texto digitado. Tem de ser estável. */
  onPesquisar?: (texto: string) => void;
  /** A última busca feita (teclado, voz ou deep link): o texto vai ao título. */
  busca?: BuscaPedida | null;
  /** Os resultados estão por cima do teclado. */
  comResultados?: boolean;
  /** Um cartão de resultado recebeu o foco. Tem de ser estável. */
  onFocarResultado?: (item: CartaoVisao) => void;
  /** OK num cartão de resultado. Tem de ser estável. */
  onAbrir?: (item: CartaoVisao) => void;
}

const NADA = () => {};

/**
 * Busca: o texto digitado em tamanho de título no topo e, abaixo, o teclado e, à direita dele, o histórico de voz. O teclado é do
 * app (não o nativo do Vega): o foco direcional anda pela grade e o OK digita. O texto e a
 * faixa de variantes ficam em `Valor`s fora do React, e a tela só redesenha ao trocar de modo.
 * Esta tela só orquestra: o desenho é de `components/busca/` e o destino do foco, de
 * `app/buscaFoco.ts`.
 */
export function TelaBusca({
  onAviso,
  onFocar,
  saidas: aoRedor,
  onPesquisar = NADA,
  busca,
  comResultados = false,
  onFocarResultado = NADA,
  onAbrir = NADA,
}: Props) {
  const controle = useContext(ContextoFoco);
  const entrada = useValor('');
  const faixa = useValor<Ativa | null>(null);
  /** O histórico mostrado: começa vazio e só o botão Atualizar o troca (`n` remonta a coluna). */
  const [vista, setVista] = useState<{itens: ItemHistorico[]; n: number}>({
    itens: [],
    n: 0,
  });
  /** `memoriaLista`: o último item da lista que teve o foco; o → do teclado volta a ele. */
  const memoriaLista = useRef<string | undefined>(undefined);
  /** O foco está num item da lista agora (um `Atualizar` que acabe agora não pode deixá-lo sem foco). */
  const naLista = useRef(false);
  /** Um `Atualizar` em andamento: outro aperto, nesse meio tempo, não faz nada. */
  const buscando = useRef(false);
  const lembrar = useCallback((id: string | null) => {
    naLista.current = id !== null;
    if (id !== null) {
      memoriaLista.current = id;
    }
  }, []);
  const [modo, setModo] = useState<Modo>('letras');
  /** Tag da 1ª casa da faixa: o ↑ das letras com variantes vai a ela por `nextFocusUp`. */
  const [acima, setAcima] = useState<number | undefined>();
  const modoAtual = useRef(modo);
  modoAtual.current = modo;
  /** A faixa fecha um instante depois de o foco sair das teclas, se nenhuma outra o receber. */
  const saida = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** A tecla com o foco agora (a última a recebê-lo): é a origem do direcional. */
  const atual = useRef<string | null>(null);
  const ultima = useRef({tipo: '', quando: 0});
  /** Depois de digitar uma variante o foco volta à letra, mas a faixa não reabre. */
  const calada = useRef(false);

  useEffect(() => {
    if (busca) {
      entrada.definir(busca.texto);
    }
  }, [busca, entrada]);

  // O ↑ da 1ª linha do teclado leva ao botão Atualizar, salvo saída declarada em contrário.
  const saidas = useMemo<Saidas>(
    () => ({cima: FOCO_ATUALIZAR, ...(aoRedor ?? SEM_SAIDAS)}),
    [aoRedor],
  );
  /** Busca a lista no servidor; ela substitui a mostrada e o foco volta a entrar no 1º item. */
  const atualizar = useCallback(async () => {
    if (buscando.current) {
      return;
    }
    buscando.current = true;
    const itens = await buscarHistorico();
    buscando.current = false;
    if (!itens) {
      onAviso(TEXTO_SEM_HISTORICO);
      return;
    }
    memoriaLista.current = undefined;
    setVista((v) => ({itens, n: v.n + 1}));
    // A coluna remonta: o item que tinha o foco sai da árvore, e o Vega não o devolve.
    if (naLista.current) {
      naLista.current = false;
      controle?.pedir(FOCO_ATUALIZAR);
    }
  }, [onAviso, controle]);

  useEffect(() => {
    const v0 = focoDaTecla('v0');
    // O nó da 1ª casa pode registrar (ou ganhar tag nativa) depois deste efeito: confere de novo
    // a cada registro dele, em vez de ler uma vez só.
    const ler = () => {
      const no = controle?.no(v0);
      setAcima((no && findNodeHandle(no)) || undefined);
    };
    ler();
    const parar = controle?.ouvirNos((id) => id === v0 && ler());
    return () => {
      parar?.();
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
      naLista.current = false;
      atual.current = tecla.id;
      if (ehVariante(tecla.id)) {
        return;
      }
      // Só as letras com variantes abrem a faixa; nas outras teclas não há conta a fazer.
      const {acao} = tecla;
      const letra =
        modoAtual.current === 'letras' && acao.tipo === 'char'
          ? acao.valor
          : '';
      const abre = VARIANTES[letra] !== undefined && !calada.current;
      calada.current = false;
      faixa.definir(abre ? {id: tecla.id, letra} : null);
    },
    [faixa, onFocar],
  );

  /** O botão Atualizar é a origem do direcional enquanto tem o foco, como uma tecla. */
  const aoFocarAtualizar = useCallback(() => {
    if (saida.current) {
      clearTimeout(saida.current);
      saida.current = null;
    }
    onFocar?.();
    naLista.current = false;
    atual.current = ID_ATUALIZAR;
    calada.current = false;
    faixa.definir(null);
  }, [faixa, onFocar]);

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
        onPesquisar(entrada.ler());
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
    [entrada, faixa, controle, onPesquisar],
  );

  /** O direcional: o que `destinoDe` manda fazer (a geometria do Vega cuida do resto). */
  const aoEvento = useCallback(
    (evt: {eventType: string; eventKeyAction?: number}) => {
      const direcao = DIRECAO[evt.eventType];
      const origem = atual.current;
      if (evt.eventKeyAction !== 0 || !direcao || !origem) {
        return;
      }
      // Meio do teclado, sem faixa: é só do Vega, o JS não faz nada.
      if (
        !faixa.ler() &&
        !ehVariante(origem) &&
        origem !== ID_ATUALIZAR &&
        !precisaDeCodigo(modoAtual.current, origem)
      ) {
        return;
      }
      const agora = Date.now();
      if (
        evt.eventType === ultima.current.tipo &&
        agora - ultima.current.quando < DEDUPE_MS
      ) {
        return;
      }
      ultima.current = {tipo: evt.eventType, quando: agora};
      // O histórico fica na coluna à direita do teclado; vazio, vale a saída declarada. Entra no
      // último item que teve o foco (`memoriaLista`) e, sem ele, no 1º.
      const alvo =
        vista.itens.find((i) => i.id === memoriaLista.current) ??
        vista.itens[0];
      const rumo = destinoDe(
        modoAtual.current,
        origem,
        faixa.ler(),
        direcao,
        alvo ? {...saidas, direita: focoDoHistorico(alvo.id)} : saidas,
      );
      if (rumo && 'foco' in rumo) {
        controle?.pedir(rumo.foco);
      } else if (rumo) {
        faixa.definir(rumo.abrirFaixa);
        controle?.pedir(focoDaTecla('v0'));
      }
    },
    [faixa, vista, controle, saidas],
  );
  useTVEventHandler(aoEvento);

  return (
    <View style={estilos.tela}>
      <Visor entrada={entrada} />
      <View style={estilos.colunaTeclado}>
        <Atualizar
          onAtualizar={atualizar}
          onFocar={aoFocarAtualizar}
          onSair={aoSair}
        />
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
      <Historico
        key={vista.n}
        itens={vista.itens}
        onFocar={onFocar}
        lembrar={lembrar}
        esquerda={FOCO_ATUALIZAR}
      />
      {busca && comResultados && (
        <Resultados
          key={busca.n}
          materias={busca.materias}
          onAbrir={onAbrir}
          onFocar={onFocarResultado}
        />
      )}
    </View>
  );
}
