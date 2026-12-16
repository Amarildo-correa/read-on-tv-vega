import {useRef, useSyncExternalStore} from 'react';

/**
 * Um valor fora do estado do React, para o que muda a cada tecla (o texto da Busca, a faixa de
 * variantes): só quem o lê com `useLido` é redesenhado, e a tela e as teclas ficam quietas.
 */
export class Valor<T> {
  constructor(private valor: T) {}

  ler = (): T => this.valor;

  definir(novo: T) {
    if (!Object.is(novo, this.valor)) {
      this.valor = novo;
      this.ouvintes.forEach((f) => f());
    }
  }

  assinar = (f: () => void): (() => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };

  private ouvintes = new Set<() => void>();
}

/** Um valor por montagem da tela. */
export function useValor<T>(inicial: T): Valor<T> {
  const ref = useRef<Valor<T> | null>(null);
  if (ref.current === null) {
    ref.current = new Valor(inicial);
  }
  return ref.current;
}

/** O valor atual; redesenha quem chama só quando ele muda. */
export function useLido<T>(valor: Valor<T>): T {
  return useSyncExternalStore(valor.assinar, valor.ler);
}
