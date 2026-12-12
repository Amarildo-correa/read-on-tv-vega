/**
 * Teclas do controle que o foco e o `Pressable` não resolvem, pela API de eventos do Vega
 * (`useTVEventHandler`, que exige `com.amazon.inputd.service` no manifest): o ☰, o ←, a soltura
 * do OK e a conferência do foco. O OK segurado é o `onLongPress` do cartão. Daqui também saem
 * os sons que o Vega não toca sozinho (`sons.ts`): borda, Voltar e ☰.
 */
import {useCallback, useRef} from 'react';
import {useTVEventHandler} from '@amazon-devices/react-native-kepler';
import type {ControleFoco} from './foco';
import {tocar} from './sons';
import {useTemporizador} from './temporizador';
import {duracao} from '../theme/tokens';

/** Valores de `eventKeyAction`: tecla apertada e solta. */
const APERTA = 0;
const SOLTA = 1;

const DIRECOES = ['up', 'down', 'left', 'right'];

/** Teclas que só fazem algo com um componente focado. */
const NAVEGACAO = ['up', 'down', 'left', 'right', 'select'];

/**
 * O Vega entrega cada evento duas vezes (VVD, `useTVEventHandler`): o ☰ alterna a coluna e
 * duas chamadas seguidas a abririam e fechariam. Eventos iguais dentro desta janela são um só.
 */
const DEDUPE_MS = 120;

interface Evento {
  eventType: string;
  eventKeyAction?: number;
}

interface Opcoes {
  /** Controle de foco da tela: diz se a tecla direcional levou o foco a algum lugar. */
  foco: ControleFoco;
  /** A direção não move o foco mas faz outra coisa (← fecha o menu): não é borda. */
  temAcao?: (direcao: string) => boolean;
  /** false quando a tela não está em foco (o Início segue montado atrás da Matéria). */
  telaAtiva: () => boolean;
  aoMenu?: () => void;
  /** ← solto; o foco preso (menu de contexto) não sai do lugar, mas o evento chega. */
  aoEsquerda?: () => void;
  /** Tecla OK solta de verdade: o `onPressOut` do `Pressable` não garante isso. */
  aoSoltarOk?: () => void;
  /** Direcional ou OK solto: hora de conferir se o foco ainda está em algum lugar. */
  aoNavegar: () => void;
}

export function useTeclasRemoto(opcoes: Opcoes) {
  const ultimoMenu = useRef(0);
  // O Vega recebe sempre a mesma função, senão cada render troca a inscrição e uma tecla que
  // chegue nesse instante se perde. As opções atuais são lidas pela ref.
  const atuais = useRef(opcoes);
  atuais.current = opcoes;
  /** Chegadas do foco quando o direcional foi apertado; null sem tecla a conferir. */
  const antes = useRef<number | null>(null);
  const borda = useTemporizador();

  /**
   * O som de borda só sai depois da soltura, com uma folga para o `onFocus`: segurando a tecla,
   * o foco anda no caminho e não há erro.
   */
  const conferirBorda = useCallback(
    (tecla: string, acao?: number) => {
      const {foco, temAcao} = atuais.current;
      if (acao === APERTA) {
        if (antes.current === null && !temAcao?.(tecla)) {
          antes.current = foco.chegadas;
        }
        return;
      }
      const de = antes.current;
      if (acao !== SOLTA || de === null) {
        return;
      }
      antes.current = null;
      borda.agendar(() => {
        if (atuais.current.telaAtiva() && foco.chegadas === de) {
          tocar('borda');
        }
      }, duracao.borda);
    },
    [borda],
  );

  const aoEvento = useCallback(
    (evt: Evento) => {
      const {telaAtiva, aoMenu, aoEsquerda, aoSoltarOk, aoNavegar} =
        atuais.current;
      if (!telaAtiva()) {
        return;
      }
      if (DIRECOES.indexOf(evt.eventType) !== -1) {
        conferirBorda(evt.eventType, evt.eventKeyAction);
      } else if (evt.eventKeyAction === APERTA) {
        // Na descida: depois da soltura, a tela já pode ter mudado.
        if (evt.eventType === 'back') {
          tocar('voltar');
        } else if (evt.eventType === 'menu') {
          tocar('menu');
        }
      }
      if (evt.eventKeyAction !== SOLTA) {
        return;
      }
      if (evt.eventType === 'left') {
        aoEsquerda?.();
      }
      if (evt.eventType === 'select') {
        aoSoltarOk?.();
      }
      if (NAVEGACAO.indexOf(evt.eventType) !== -1) {
        aoNavegar();
      } else if (
        evt.eventType === 'menu' &&
        Date.now() - ultimoMenu.current > DEDUPE_MS
      ) {
        ultimoMenu.current = Date.now();
        aoMenu?.();
      }
    },
    [conferirBorda],
  );
  useTVEventHandler(aoEvento);
}
