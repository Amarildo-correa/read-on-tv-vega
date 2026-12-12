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
import {createContext, useContext, useEffect, useRef, useState} from 'react';
import {findNodeHandle, type View} from 'react-native';
import {FocusManager} from '@amazon-devices/react-native-kepler';
import {duracao} from '../theme/tokens';

/** O que o controle precisa da plataforma; separado para os testes. */
export interface PlataformaFoco {
  handle: (no: View) => number | null;
  focar: (handle: number) => void;
}

const VEGA: PlataformaFoco = {
  handle: (no) => findNodeHandle(no),
  focar: (handle) => FocusManager.focus(handle),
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

  constructor(private plataforma: PlataformaFoco = VEGA) {}

  registrar(id: string, no: View) {
    this.nos.set(id, no);
    if (this.pedido?.alvo === id) {
      this.tentar();
    }
  }

  /** Só esquece se o nó ainda é o registrado: a lista nova pode montar antes de a velha sair. */
  esquecer(id: string, no: View) {
    if (this.nos.get(id) === no) {
      this.nos.delete(id);
      // O nó sai da árvore sem `onBlur`: o foco foi junto.
      this.perdeu(id);
    }
  }

  no(id: string): View | undefined {
    return this.nos.get(id);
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
 * Registra um focável no controle da tela. Devolve a ref do componente, se ele está focado e
 * os avisos a chamar no `onFocus` e no `onBlur`. Acompanha a reciclagem: se o id muda na mesma view, o registro muda junto.
 */
export function useFocavel(id: string) {
  const controle = useContext(ContextoFoco);
  const ref = useRef<View>(null);
  const [focado, setFocado] = useState(false);
  useEffect(() => {
    const no = ref.current;
    if (!controle || !no) {
      return;
    }
    controle.registrar(id, no);
    return () => controle.esquecer(id, no);
  }, [controle, id]);
  return {
    ref,
    focado,
    aoReceber: () => {
      setFocado(true);
      controle?.recebeu(id);
    },
    aoPerder: () => {
      setFocado(false);
      controle?.perdeu(id);
    },
  };
}
