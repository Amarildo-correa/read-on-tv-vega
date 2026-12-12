import {useCallback, useEffect, useMemo, useRef} from 'react';

/** Um `setTimeout` por vez: agendar substitui o anterior, e desmontar cancela. */
export function useTemporizador() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelar = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const agendar = useCallback(
    (fn: () => void, ms: number) => {
      cancelar();
      timer.current = setTimeout(fn, ms);
    },
    [cancelar],
  );

  useEffect(() => cancelar, [cancelar]);

  return useMemo(() => ({agendar, cancelar}), [agendar, cancelar]);
}
