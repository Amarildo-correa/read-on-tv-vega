import {useCallback, useMemo, useRef, useState} from 'react';
import type {CartaoVisao} from '../domain/tipos';

/**
 * Estado do menu de contexto, o único lugar que diz se ele está aberto. `item` é o cartão de
 * onde ele abriu (para desenhar); `estaAberto` vale já, antes do próximo render.
 */
export function useMenuContexto() {
  const [item, setItem] = useState<CartaoVisao | null>(null);
  const aberto = useRef(false);

  const abrir = useCallback((novo: CartaoVisao) => {
    aberto.current = true;
    setItem(novo);
  }, []);

  const fechar = useCallback(() => {
    aberto.current = false;
    setItem(null);
  }, []);

  const estaAberto = useCallback(() => aberto.current, []);

  return useMemo(
    () => ({item, abrir, fechar, estaAberto}),
    [item, abrir, fechar, estaAberto],
  );
}
