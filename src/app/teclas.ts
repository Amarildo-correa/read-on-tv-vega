/**
 * Teclas do controle que o foco e o `Pressable` não resolvem, pela API de eventos do Vega
 * (`useTVEventHandler`, que exige `com.amazon.inputd.service` no manifest): o ☰, o ←, o →, a soltura
 * do OK e a conferência do foco. O OK segurado é o `onLongPress` do cartão. Os sons, o módulo
 * nativo toca sozinho.
 */
import {useCallback, useRef} from 'react';
import {useTVEventHandler} from '@amazon-devices/react-native-kepler';

/** Valor de `eventKeyAction`: tecla solta. */
const SOLTA = 1;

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
  /** false quando a tela não está em foco (o Início segue montado atrás da Matéria). */
  telaAtiva: () => boolean;
  aoMenu?: () => void;
  /** ← solto; o foco preso (menu de contexto) não sai do lugar, mas o evento chega. */
  aoEsquerda?: () => void;
  /**
   * → solto, com a hora em que foi apertado: o foco pode ter andado com a própria tecla, e
   * quem recebe precisa saber se ele já estava no lugar antes dela.
   */
  aoDireita?: (apertadaEm: number) => void;
  /** Tecla OK solta de verdade: o `onPressOut` do `Pressable` não garante isso. */
  aoSoltarOk?: () => void;
  /** Direcional ou OK solto: hora de conferir se o foco ainda está em algum lugar. */
  aoNavegar: () => void;
}

export function useTeclasRemoto(opcoes: Opcoes) {
  const ultimoMenu = useRef(0);
  /** Hora do 1º aperto do → ainda não solto (a tecla segurada repete o aperto). */
  const direitaDesde = useRef<number | null>(null);
  // O Vega recebe sempre a mesma função, senão cada render troca a inscrição e uma tecla que
  // chegue nesse instante se perde. As opções atuais são lidas pela ref.
  const atuais = useRef(opcoes);
  atuais.current = opcoes;
  const aoEvento = useCallback((evt: Evento) => {
    const {telaAtiva, aoMenu, aoEsquerda, aoDireita, aoSoltarOk, aoNavegar} =
      atuais.current;
    if (!telaAtiva()) {
      return;
    }
    if (evt.eventKeyAction !== SOLTA) {
      if (evt.eventType === 'right') {
        direitaDesde.current ??= Date.now();
      }
      return;
    }
    if (evt.eventType === 'left') {
      aoEsquerda?.();
    }
    // A 2ª entrega da mesma soltura já não acha o aperto.
    if (evt.eventType === 'right' && direitaDesde.current !== null) {
      const apertadaEm = direitaDesde.current;
      direitaDesde.current = null;
      aoDireita?.(apertadaEm);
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
  }, []);
  useTVEventHandler(aoEvento);
}
