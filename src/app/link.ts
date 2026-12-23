import {useCallback, useEffect, useRef} from 'react';
import {Linking} from 'react-native';
import type {NavigationContainerRefWithCurrent} from '@amazon-devices/react-navigation__native';
import {buscaDoLink, idDoLink} from '../domain/link';
import type {PilhaRaiz} from '../App';
import {pedir} from './pedidos';

/**
 * Atende os deep links (matéria e busca), com o app fechado (`getInitialURL`) ou já aberto (evento
 * `url`). Devolve o `onReady` da navegação: um link que chega antes dela espera por ele.
 */
export function useDeepLinks(
  navegacao: NavigationContainerRefWithCurrent<PilhaRaiz>,
): () => void {
  const pendente = useRef<string | undefined>(undefined);

  const abrirPendente = useCallback(() => {
    const id = pendente.current;
    if (id !== undefined && navegacao.isReady()) {
      pendente.current = undefined;
      navegacao.navigate('Materia', {id});
    }
  }, [navegacao]);

  useEffect(() => {
    const abrir = (url: string | null) => {
      console.log('[link] ' + url);
      const texto = buscaDoLink(url);
      if (texto !== undefined) {
        // Mesmo caminho dos pedidos de voz, que já esperam a navegação.
        pedir({acao: 'procurar', texto});
        return;
      }
      pendente.current = idDoLink(url) ?? pendente.current;
      abrirPendente();
    };
    const sub = Linking.addEventListener('url', ({url}) => abrir(url));
    Linking.getInitialURL().then(abrir, (e: unknown) =>
      console.error('[link] falha ao ler o link: ' + String(e)),
    );
    return () => sub.remove();
  }, [abrirPendente]);

  return abrirPendente;
}
