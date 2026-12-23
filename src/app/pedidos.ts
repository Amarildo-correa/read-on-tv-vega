import {useCallback, useEffect} from 'react';
import {
  StackActions,
  type NavigationContainerRefWithCurrent,
} from '@amazon-devices/react-navigation__native';
import {responder, type Pedido} from '../domain/pedido';
import {carregarMaterias} from '../services/agenciaBrasil';
import type {Materia} from '../domain/tipos';
import type {PilhaRaiz} from '../App';
import {avisarDeFora} from './avisos';

/** O que a tela de Busca mostra: o texto pedido e o que foi achado. */
export interface BuscaPedida {
  /** Muda a cada pedido, mesmo com o texto igual. */
  n: number;
  texto: string;
  materias: Materia[];
}

let numero = 0;
let buscaGuardada: BuscaPedida | undefined;
let mostrar: ((busca: BuscaPedida) => void) | undefined;

/** O Início recebe aqui as buscas pedidas, inclusive a que chegou antes de ele montar. */
export function ouvirBuscas(
  ouvinte: (busca: BuscaPedida) => void,
): () => void {
  mostrar = ouvinte;
  const guardada = buscaGuardada;
  buscaGuardada = undefined;
  if (guardada) {
    ouvinte(guardada);
  }
  return () => {
    mostrar = undefined;
  };
}

/** Com o app fechado, o pedido chega antes da navegação: fica guardado até ela existir. */
let pendente: Pedido | undefined;
let atendente: ((pedido: Pedido) => void) | undefined;

/** Abre ou procura uma matéria; pode ser chamado a qualquer momento. */
export function pedir(pedido: Pedido): void {
  if (atendente) {
    atendente(pedido);
  } else {
    pendente = pedido;
  }
}

/**
 * Atende os pedidos: abre a Matéria, ou a Busca com o texto e os resultados. Devolve o `onReady` da
 * navegação: antes dela, o pedido espera.
 */
export function usePedidos(
  navegacao: NavigationContainerRefWithCurrent<PilhaRaiz>,
): () => void {
  const atender = useCallback(
    async (pedido: Pedido) => {
      console.log('[pedido] ' + JSON.stringify(pedido));
      const voltarAoInicio = () => {
        if (navegacao.canGoBack()) {
          navegacao.dispatch(StackActions.popToTop());
        }
      };
      try {
        const resposta = responder(await carregarMaterias(), pedido);
        console.log('[pedido] resposta: ' + resposta.tipo);
        if (resposta.tipo === 'materia') {
          navegacao.navigate('Materia', {id: resposta.id});
          return;
        }
        voltarAoInicio();
        if (resposta.texto === '') {
          avisarDeFora('Esta notícia não está mais na lista');
          return;
        }
        const busca = {
          n: ++numero,
          texto: resposta.texto,
          materias: resposta.tipo === 'lista' ? resposta.materias : [],
        };
        if (mostrar) {
          mostrar(busca);
        } else {
          buscaGuardada = busca;
        }
        if (resposta.tipo === 'nada') {
          avisarDeFora(`Nenhuma notícia encontrada para “${resposta.texto}”`);
        }
      } catch (e) {
        // Sem a carga, o Início já mostra o erro e o Tentar de novo.
        console.error('[pedido] falhou: ' + String(e));
        voltarAoInicio();
      }
    },
    [navegacao],
  );

  const comecar = useCallback(() => {
    atendente = atender;
    const guardado = pendente;
    pendente = undefined;
    if (guardado) {
      atender(guardado);
    }
    return () => {
      atendente = undefined;
    };
  }, [atender]);

  useEffect(() => {
    // Remontagem do App com a navegação já pronta (Fast Refresh): o `onReady` não vem de novo.
    if (navegacao.isReady()) {
      return comecar();
    }
    return undefined;
  }, [navegacao, comecar]);

  return comecar;
}
