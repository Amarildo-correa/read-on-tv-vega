/**
 * Controle do foco por código. O Vega não restaura o foco sozinho: ao voltar de uma tela, ou
 * quando o componente focado sai da árvore, nada fica focado e o direcional parece preso.
 * E um pedido de foco feito cedo demais (tela ainda em transição, item ainda não montado) é
 * ignorado sem aviso.
 *
 * Por isso os focáveis se registram por id (`useFocavel`), e não por nó: o Carousel recicla
 * as views, e o nó guardado de um cartão pode já mostrar outro. Um pedido espera o alvo
 * montar, foca, confirma pelo `onFocus` e repete até pegar ou vencer. (`getFocused()` não
 * serve para confirmar: nesta versão do Vega devolve sempre `undefined`.)
 */
import {createContext, useContext, useEffect, useRef} from 'react';
import {DeviceEventEmitter, findNodeHandle, type View} from 'react-native';
import {FocoNativo} from '@amazon-devices/foco-nativo';
import {FocusManager} from '@amazon-devices/react-native-kepler';
import {duracao} from '../theme/tokens';

/** O que o controle precisa da plataforma; separado para os testes. */
export interface PlataformaFoco {
  handle: (no: View) => number | null;
  focar: (handle: number) => void;
}

const VEGA: PlataformaFoco = {
  handle: (no) => findNodeHandle(no),
  focar: (handle) => {
    // Quem leva o foco é o app, não o direcional: sem o som de movimento.
    FocoNativo.silenciar(duracao.semSomFoco);
    FocusManager.focus(handle);
  },
};

interface Pedido {
  alvo: string;
  ate: number;
  /** Verificações seguidas com o foco no alvo. */
  confirmado: number;
}

/** Duas seguidas: no fim da transição entre telas o foco recém-dado ainda pode cair. */
const CONFIRMACOES = 2;

export class ControleFoco {
  private nos = new Map<string, View>();
  private pedido: Pedido | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** Id com o foco agora, segundo os eventos; null quando nenhum registrado o tem. */
  private atual: string | null = null;
  /** Quantas vezes o foco chegou a um focável: a tecla que não muda isto bateu numa borda. */
  chegadas = 0;
  private timerConferir: ReturnType<typeof setTimeout> | null = null;
  private ouvintesNos = new Set<(id: string) => void>();

  constructor(private plataforma: PlataformaFoco = VEGA) {}

  registrar(id: string, no: View) {
    this.nos.set(id, no);
    if (this.pedido?.alvo === id) {
      this.tentar();
    }
    this.ouvintesNos.forEach((f) => f(id));
  }

  /**
   * Avisa quando o nó de um id entra ou sai. Um guia de foco aponta para um nó, e o conteúdo
   * monta depois do esqueleto: é aqui que ele passa a ser alcançável. Devolve o cancelamento.
   */
  ouvirNos(ouvinte: (id: string) => void): () => void {
    this.ouvintesNos.add(ouvinte);
    return () => {
      this.ouvintesNos.delete(ouvinte);
    };
  }

  /** Só esquece se o nó ainda é o registrado: a lista nova pode montar antes de a velha sair. */
  esquecer(id: string, no: View) {
    if (this.nos.get(id) === no) {
      this.nos.delete(id);
      // O nó sai da árvore sem `onBlur`: o foco foi junto.
      this.perdeu(id);
      this.ouvintesNos.forEach((f) => f(id));
    }
  }

  no(id: string): View | undefined {
    return this.nos.get(id);
  }

  /** Id com o foco agora, para devolvê-lo depois; null se nenhum registrado o tem. */
  emFoco(): string | null {
    return this.atual;
  }

  /** Um focável recebeu o foco. Se não é o alvo do pedido, o usuário já foi para outro lugar. */
  recebeu(id: string) {
    this.atual = id;
    this.chegadas++;
    if (this.pedido && this.pedido.alvo !== id) {
      this.cancelar();
    }
  }

  /** Um focável perdeu o foco. */
  perdeu(id: string) {
    if (this.atual === id) {
      this.atual = null;
    }
  }

  /**
   * Rede de segurança, chamada a cada tecla: se o foco não estiver em lugar nenhum, chama
   * `recuperar`. Espera um pouco porque, entre dois itens, o `onBlur` chega antes do `onFocus`.
   */
  conferir(recuperar: () => void) {
    if (this.timerConferir) {
      clearTimeout(this.timerConferir);
    }
    this.timerConferir = setTimeout(() => {
      this.timerConferir = null;
      if (this.atual === null && !this.pedido) {
        recuperar();
      }
    }, duracao.trocaFoco);
  }

  /** Leva o foco ao alvo, esperando ele montar. Um pedido novo substitui o anterior. */
  pedir(alvo: string) {
    this.cancelar();
    this.pedido = {alvo, ate: Date.now() + duracao.focoLimite, confirmado: 0};
    this.tentar();
  }

  cancelar() {
    this.pedido = null;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.timerConferir) {
      clearTimeout(this.timerConferir);
      this.timerConferir = null;
    }
  }

  private tentar() {
    const {pedido} = this;
    if (!pedido) {
      return;
    }
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.atual === pedido.alvo) {
      pedido.confirmado++;
      if (pedido.confirmado >= CONFIRMACOES) {
        this.pedido = null;
        return;
      }
    } else {
      pedido.confirmado = 0;
      if (Date.now() > pedido.ate) {
        this.pedido = null;
        return;
      }
      const no = this.nos.get(pedido.alvo);
      const handle = no ? this.plataforma.handle(no) : null;
      if (handle !== null) {
        this.plataforma.focar(handle);
      }
    }
    this.timer = setTimeout(() => this.tentar(), duracao.focoTentativa);
  }
}

/** Controle da tela atual; cada tela cria o seu. */
export const ContextoFoco = createContext<ControleFoco | null>(null);

export function useControleFoco(): ControleFoco {
  const ref = useRef<ControleFoco | null>(null);
  if (ref.current === null) {
    ref.current = new ControleFoco();
  }
  const controle = ref.current;
  useEffect(() => () => controle.cancelar(), [controle]);
  return controle;
}

/**
 * O foco chega ao JS por um evento do módulo nativo, que toma o lugar do `onFocus`/`onBlur`
 * do React: o número é o tag da view, positivo quando ela ganha o foco e negativo quando
 * perde. O visual e o som quem troca é o nativo, sem redesenhar nada.
 */
export const EVENTO_FOCO = 'FocoNativo';

const ouvintes = new Map<number, (ganhou: boolean) => void>();

DeviceEventEmitter.addListener(EVENTO_FOCO, (aviso: number) =>
  ouvintes.get(Math.abs(aviso))?.(aviso > 0),
);

/** Desenho das camadas: segue o foco, ou fica preso no repouso ou no foco. */
export const DESENHO = {segue: 0, repouso: 1, foco: 2} as const;

interface Avisos {
  onFocus?: () => void;
  onBlur?: () => void;
  desenho?: (typeof DESENHO)[keyof typeof DESENHO];
}

/**
 * Registra um focável, uma vez, no controle da tela e no módulo nativo. `ref` vai no
 * `Pressable`; `destaque` e `repouso` nas duas camadas sobrepostas (com
 * `collapsable={false}`), entre as quais o nativo alterna. Acompanha a reciclagem: se o id
 * muda na mesma view, o registro no controle muda junto.
 */
export function useFocavel(
  id: string,
  {onFocus, onBlur, desenho = DESENHO.segue}: Avisos = {},
) {
  const controle = useContext(ContextoFoco);
  const ref = useRef<View>(null);
  const destaque = useRef<View>(null);
  const repouso = useRef<View>(null);
  const tag = useRef<number | null>(null);
  // O evento chega fora do React: lê o id e os avisos do último render.
  const atuais = useRef({id, controle, onFocus, onBlur});
  atuais.current = {id, controle, onFocus, onBlur};

  useEffect(() => {
    const meu = ref.current && findNodeHandle(ref.current);
    if (meu === null || meu === undefined) {
      return;
    }
    tag.current = meu;
    ouvintes.set(meu, (ganhou) => {
      const a = atuais.current;
      if (ganhou) {
        a.controle?.recebeu(a.id);
        a.onFocus?.();
      } else {
        a.controle?.perdeu(a.id);
        a.onBlur?.();
      }
    });
    const on = destaque.current && findNodeHandle(destaque.current);
    const off = repouso.current && findNodeHandle(repouso.current);
    if (on && off) {
      FocoNativo.ligar(meu, on, off);
    }
    return () => {
      ouvintes.delete(meu);
      FocoNativo.desligar(meu);
    };
  }, []);

  // Depois do registro acima: os efeitos rodam na ordem em que estão escritos.
  useEffect(() => {
    if (tag.current !== null) {
      FocoNativo.forcar(tag.current, desenho);
    }
  }, [desenho]);

  useEffect(() => {
    const no = ref.current;
    if (!controle || !no) {
      return;
    }
    controle.registrar(id, no);
    return () => controle.esquecer(id, no);
  }, [controle, id]);

  return {ref, destaque, repouso};
}
