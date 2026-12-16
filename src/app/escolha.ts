import {useCallback, useEffect, useRef, useState} from 'react';

/**
 * Escolha que aparece na hora e só vale depois de uma pausa. Na TV focar já seleciona: com a
 * tecla segurada, o foco atravessa várias abas, e montar o conteúdo de cada uma travaria a
 * navegação. `vista` acompanha o foco; `aplicada` é a que tem o conteúdo na tela.
 *
 * `pronta` é false da troca até o foco assentar: nesse tempo a tela desmonta o conteúdo antigo e
 * mostra o esqueleto, e assim o foco nunca entra num conteúdo que vai sair.
 */
export function useEscolhaAdiada<T extends string | number>(
  inicial: T,
  pausaMs: number,
) {
  const [vista, setVista] = useState<T>(inicial);
  const [aplicada, setAplicada] = useState<T>(inicial);
  const [pronta, setPronta] = useState(true);
  const aplicadaRef = useRef<T>(inicial);
  const pendente = useRef<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Aplica já a escolha pendente. Devolve false se não havia nenhuma. */
  const aplicarJa = useCallback((): boolean => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const nova = pendente.current;
    pendente.current = null;
    setPronta(true);
    if (nova === null || nova === aplicadaRef.current) {
      return false;
    }
    aplicadaRef.current = nova;
    setAplicada(nova);
    return true;
  }, []);

  const escolher = useCallback(
    (valor: T) => {
      setVista(valor);
      // Voltar à aplicada no meio do caminho também espera: passar por ela não a remonta.
      if (valor !== aplicadaRef.current) {
        setPronta(false);
      }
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

  return {vista, aplicada, pronta, escolher, aplicarJa};
}
