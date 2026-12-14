/** Valor de cada ajuste. O que não foi mexido fica no padrão. */
import type {Ajuste, SecaoAjustes} from './tipos';

export type Escolhas = Record<string, string>;

/** Id da opção que vale: a escolhida, ou a 1ª. */
export const valorDe = (ajuste: Ajuste, escolhas: Escolhas): string =>
  escolhas[ajuste.id] ?? ajuste.opcoes[0].id;

export const ajustesDe = (secoes: SecaoAjustes[]): Ajuste[] =>
  secoes.reduce<Ajuste[]>((todos, s) => todos.concat(s.ajustes), []);
