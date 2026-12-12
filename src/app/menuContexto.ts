import {useCallback, useMemo, useRef, useState} from 'react';
import type {CartaoVisao} from '../domain/tipos';

/**
 * Estado do menu de contexto, o único lugar que diz se ele está aberto. `item` é o cartão de
 * onde ele abriu; `estaAberto` vale já, antes do próximo render. `desenhado` é o mesmo cartão,
 * mas dura até o fim da animação de saída (`saiu`).
 */
export function useMenuContexto() {
  const [item, setItem] = useState<CartaoVisao | null>(null);
  const [desenhado, setDesenhado] = useState<CartaoVisao | null>(null);
  const aberto = useRef(false);

  const abrir = useCallback((novo: CartaoVisao) => {
    aberto.current = true;
    setItem(novo);
    setDesenhado(novo);
  }, []);

  const fechar = useCallback(() => {
    aberto.current = false;
    setItem(null);
  }, []);

  const saiu = useCallback(() => {
    if (!aberto.current) {
      setDesenhado(null);
    }
  }, []);

  const estaAberto = useCallback(() => aberto.current, []);

  return useMemo(
    () => ({item, desenhado, abrir, fechar, saiu, estaAberto}),
    [item, desenhado, abrir, fechar, saiu, estaAberto],
  );
}
