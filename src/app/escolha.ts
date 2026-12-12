import {useCallback, useEffect, useRef, useState} from 'react';

/**
 * Escolha que aparece na hora e só vale depois de uma pausa. Na TV focar já seleciona: com a
 * tecla segurada, o foco atravessa várias abas, e montar o conteúdo de cada uma travaria a
 * navegação. `vista` acompanha o foco; `aplicada` é a que tem o conteúdo na tela.
 */
export function useEscolhaAdiada(inicial: number, pausaMs: number) {
  const [vista, setVista] = useState(inicial);
  const [aplicada, setAplicada] = useState(inicial);
  const aplicadaRef = useRef(inicial);
  const pendente = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Aplica já a escolha pendente. Devolve false se não havia nenhuma. */
  const aplicarJa = useCallback((): boolean => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const nova = pendente.current;
    pendente.current = null;
    if (nova === null || nova === aplicadaRef.current) {
      return false;
    }
    aplicadaRef.current = nova;
    setAplicada(nova);
    return true;
  }, []);

  const escolher = useCallback(
    (valor: number) => {
      setVista(valor);
      pendente.current = valor;
      if (timer.current) {
        clearTimeout(timer.current);
      }
      timer.current = setTimeout(aplicarJa, pausaMs);
    },
    [aplicarJa, pausaMs],
  );

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  return {vista, aplicada, escolher, aplicarJa};
}
