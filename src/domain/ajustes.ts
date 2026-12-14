/** Configurações: valores e posição, guardados enquanto o app está aberto. */
import type {Ajuste} from './tipos';

export type Escolhas = Record<string, string>;

/** Id da opção que vale: a escolhida, ou a 1ª. */
export const valorDe = (ajuste: Ajuste, escolhas: Escolhas): string =>
  escolhas[ajuste.id] ?? ajuste.opcoes[0].id;

/**
 * O que sobrevive à troca de destino, que desmonta a tela. Não é estado do React: quem muda
 * a tela é ela mesma.
 */
export class MemoriaAjustes {
  escolhas: Escolhas = {};
  /** Índice do último ajuste focado. */
  ultimo = 0;
  /** O foco está na coluna das opções: o Voltar o devolve ao ajuste. */
  naOpcao = false;
}
