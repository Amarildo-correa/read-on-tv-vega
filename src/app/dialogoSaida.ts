import {useCallback, useMemo, useRef, useState} from 'react';
import type {ControleFoco} from './foco';

/**
 * Estado do alerta de saída. `estaAberto` vale já, antes do próximo render. `abrir` guarda quem
 * tinha o foco, e `fechar` o devolve (null se ninguém tinha), para o foco voltar ao lugar.
 */
export function useDialogoSaida(foco: ControleFoco) {
  const [visivel, setVisivel] = useState(false);
  const aberto = useRef(false);
  const origem = useRef<string | null>(null);

  const abrir = useCallback(() => {
    origem.current = foco.emFoco();
    aberto.current = true;
    setVisivel(true);
  }, [foco]);

  const fechar = useCallback((): string | null => {
    aberto.current = false;
    setVisivel(false);
    return origem.current;
  }, []);

  const estaAberto = useCallback(() => aberto.current, []);

  return useMemo(
    () => ({visivel, abrir, fechar, estaAberto}),
    [visivel, abrir, fechar, estaAberto],
  );
}
