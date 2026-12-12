/**
 * Teclas do controle que o foco do Vega não resolve sozinho, pela API de eventos do Vega
 * (`useTVEventHandler`, que exige `com.amazon.inputd.service` no manifest).
 *
 * O TVEventHandler só observa: não impede o comportamento padrão (o `onPress` do Pressable
 * ainda dispara ao soltar o OK). Por isso `pressSuprimido()` diz se o OK que está sendo
 * solto foi um OK longo, e quem trata o `onPress` o ignora.
 */
import {useCallback, useEffect, useRef} from 'react';
import {useTVEventHandler} from '@amazon-devices/react-native-kepler';
import {duracao} from '../theme/tokens';

/** ação de `eventKeyAction`: 0 = apertada (repete enquanto segura), 1 = solta. */
const APERTADA = 0;
const SOLTA = 1;

/** Teclas que só fazem algo com um componente focado. */
const NAVEGACAO = ['up', 'down', 'left', 'right', 'select'];

/** Atraso do timer do OK longo, em ms, a partir do qual a thread estava travada. */
const FOLGA_ATRASO_MS = 100;

/** Janela, em ms, depois do OK longo em que o `onPress` da soltura ainda é descartado. */
const FOLGA_SOLTURA_MS = 400;

/**
 * O Vega entrega cada evento duas vezes (VVD, `useTVEventHandler`): o ☰ alterna a coluna e
 * duas chamadas seguidas a abririam e fechariam. Eventos iguais dentro desta janela são um só.
 */
const DEDUPE_MS = 120;

/** Se a soltura do OK se perder, o estado "OK segurado" vence depois deste tempo sem eventos. */
const OK_PRESO_MS = 3000;

interface Evento {
  eventType: string;
  eventKeyAction?: number;
}

interface Opcoes {
  /** false quando a tela não está em foco (o Início segue montado atrás da Matéria). */
  telaAtiva: () => boolean;
  /** OK longo só vale quando isto devolve true (ex.: foco num cartão). */
  longoAtivo?: () => boolean;
  aoSegurar?: () => void;
  /**
   * OK longo solto. Só aqui se pode tirar o foco do cartão: se ele sair com o OK apertado, o
   * `Carousel` não vê a soltura e para de responder ao direcional.
   */
  aoSoltarLongo?: () => void;
  aoMenu?: () => void;
  /** Direcional ou OK solto: hora de conferir se o foco ainda está em algum lugar. */
  aoNavegar: () => void;
}

export function useTeclasRemoto({
  telaAtiva,
  longoAtivo,
  aoSegurar,
  aoSoltarLongo,
  aoMenu,
  aoNavegar,
}: Opcoes) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const segurando = useRef(false);
  const disparou = useRef(false);
  const suprimirAte = useRef(0);
  const ultimoMenu = useRef(0);
  const ultimoSelect = useRef(0);
  /**
   * Depois de um OK longo, o que aparece sob o foco (o menu de contexto) não pode receber
   * o OK que ainda está apertado: 'solta' espera a soltura, 'novo' espera um OK novo.
   */
  const bloqueio = useRef<'solta' | 'novo' | null>(null);

  /** Esquece qualquer OK em curso: tela sem foco, desmontagem ou soltura perdida. */
  const reiniciar = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    segurando.current = false;
    disparou.current = false;
    suprimirAte.current = 0;
    bloqueio.current = null;
  }, []);

  useEffect(() => reiniciar, [reiniciar]);

  const armarLongo = (ms: number) => {
    const previsto = Date.now() + ms;
    timer.current = setTimeout(() => {
      // Disparou atrasado: a thread estava ocupada e a soltura pode estar na fila. Espera por ela.
      if (Date.now() - previsto > FOLGA_ATRASO_MS) {
        armarLongo(FOLGA_ATRASO_MS);
        return;
      }
      timer.current = null;
      disparou.current = true;
      bloqueio.current = 'solta';
      aoSegurar?.();
    }, ms);
  };

  // Refeito a cada render para ler as opções atuais; o Vega recebe sempre a mesma função, senão
  // cada render troca a inscrição e uma tecla que chegue nesse instante se perde.
  const tratar = useRef<(evt: Evento) => void>(() => {});
  tratar.current = (evt: Evento) => {
    const agora = Date.now();
    if (
      evt.eventKeyAction === SOLTA &&
      NAVEGACAO.indexOf(evt.eventType) !== -1 &&
      telaAtiva()
    ) {
      aoNavegar();
    }
    if (evt.eventType === 'select') {
      // Soltura perdida: um OK depois de um longo silêncio não continua o anterior.
      if (segurando.current && agora - ultimoSelect.current > OK_PRESO_MS) {
        reiniciar();
      }
      ultimoSelect.current = agora;
      if (!telaAtiva()) {
        reiniciar();
        return;
      }
      if (evt.eventKeyAction === APERTADA && bloqueio.current === 'novo') {
        bloqueio.current = null;
      }
      if (evt.eventKeyAction === APERTADA && !segurando.current) {
        segurando.current = true;
        disparou.current = false;
        if (longoAtivo?.()) {
          armarLongo(duracao.segurarOk);
        }
      } else if (evt.eventKeyAction === SOLTA) {
        if (timer.current) {
          clearTimeout(timer.current);
          timer.current = null;
        }
        if (disparou.current) {
          suprimirAte.current = agora + FOLGA_SOLTURA_MS;
          aoSoltarLongo?.();
        }
        if (bloqueio.current === 'solta') {
          bloqueio.current = 'novo';
        }
        segurando.current = false;
        disparou.current = false;
      }
    } else if (evt.eventType === 'menu' && evt.eventKeyAction === SOLTA) {
      if (!telaAtiva()) {
        return;
      }
      if (agora - ultimoMenu.current > DEDUPE_MS) {
        ultimoMenu.current = agora;
        aoMenu?.();
      }
    }
  };
  const aoEvento = useCallback((evt: Evento) => tratar.current(evt), []);
  useTVEventHandler(aoEvento);

  /** true enquanto o OK longo está em curso ou acabou de ser solto. */
  const pressSuprimido = useCallback(
    () =>
      bloqueio.current !== null ||
      (disparou.current && Date.now() - ultimoSelect.current < OK_PRESO_MS) ||
      Date.now() < suprimirAte.current,
    [],
  );

  return {pressSuprimido, reiniciar};
}
