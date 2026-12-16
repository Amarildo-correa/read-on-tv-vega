/**
 * Para onde o foco vai na Busca quando a geometria do Vega não resolve: a faixa de variantes,
 * as bordas do teclado e a saída para o que estiver em volta. Puro, sem React.
 *
 * A regra é uma só: o que tem vizinho na grade fica com o foco cartesiano do Vega; onde não
 * há tecla naquela direção, vale a saída declarada (`Saidas`). Um item novo ao redor do
 * teclado (acima, abaixo, à direita) entra só pelo mapa de saídas.
 */
import {
  celulas,
  ehVariante,
  TECLA_ENTRADA,
  valorDe,
  VARIANTES,
  vizinho,
  vizinhoLateral,
  type Direcao,
  type Modo,
} from '../domain/busca';

/** Id de uma tecla no controle de foco. */
export const focoDaTecla = (id: string): string => `tecla:${id}`;

/** Id de um item do histórico no controle de foco. */
export const focoDoHistorico = (id: string): string => `historico:${id}`;

/** Id do botão Atualizar (do histórico) no controle de foco: o 1º item alcançável da Busca. */
export const FOCO_ATUALIZAR = 'busca:atualizar';

/**
 * O "atual" de `destinoDe` quando o foco está no botão Atualizar: ele faz parte do mesmo grupo
 * do teclado (1ª linha), e quem decide as saídas dele é o código, não a geometria do Vega.
 */
export const ID_ATUALIZAR = 'atualizar';

/** Ids de foco (do controle da tela) para onde cada borda do teclado leva; falta = preso. */
export type Saidas = Partial<Record<Direcao, string>>;

/** A letra que abriu a faixa de variantes. */
export interface Ativa {
  id: string;
  letra: string;
}

/** O que fazer: focar um id, ou abrir a faixa da letra (e focar a 1ª variante). */
export type Rumo = {foco: string} | {abrirFaixa: Ativa} | null;

const lado = (d: Direcao): d is 'esquerda' | 'direita' =>
  d === 'esquerda' || d === 'direita';

/** Tecla vizinha de `origem` (com o salto de linha nas pontas) ou a saída da borda. */
function alem(
  modo: Modo,
  origem: string,
  direcao: Direcao,
  saidas: Saidas,
): Rumo {
  const tecla = lado(direcao)
    ? vizinhoLateral(modo, origem, direcao)
    : vizinho(modo, origem, direcao);
  const id = tecla ? focoDaTecla(tecla) : saidas[direcao];
  return id ? {foco: id} : null;
}

/**
 * O destino do direcional. `atual` é o id da tecla com o foco (`0-0`, ou `v0` numa casa da
 * faixa); `faixa` é a letra de origem quando a faixa está aberta. Null: nada a fazer (o Vega
 * move o foco, ou o guia o segura).
 */
export function destinoDe(
  modo: Modo,
  atual: string,
  faixa: Ativa | null,
  direcao: Direcao,
  saidas: Saidas,
): Rumo {
  if (atual === ID_ATUALIZAR) {
    // ↓ entra nas teclas; ↑ não há nada (a saída `cima` é a que leva a ele); ← e → são as saídas.
    if (direcao === 'baixo') {
      return {foco: focoDaTecla(TECLA_ENTRADA)};
    }
    const id = direcao === 'cima' ? undefined : saidas[direcao];
    return id ? {foco: id} : null;
  }
  if (ehVariante(atual)) {
    if (!faixa) {
      return null;
    }
    const casa = Number(atual.slice(1));
    const ultima = (VARIANTES[faixa.letra]?.length ?? 1) - 1;
    if (direcao === 'baixo') {
      return {foco: focoDaTecla(faixa.id)};
    }
    // Dentro da faixa, ←/→ andam pelas casas (o Vega); nas pontas, saem pela letra de origem.
    if (
      (direcao === 'esquerda' && casa > 0) ||
      (direcao === 'direita' && casa < ultima)
    ) {
      return null;
    }
    return alem(modo, faixa.id, direcao, saidas);
  }
  const letra = modo === 'letras' ? valorDe(modo, atual) : '';
  if (direcao === 'cima' && VARIANTES[letra]) {
    return {abrirFaixa: {id: atual, letra}};
  }
  // Tem vizinho reto: é do Vega. Só a borda (ou o vazio) é daqui.
  return vizinho(modo, atual, direcao)
    ? null
    : alem(modo, atual, direcao, saidas);
}

const INTERESSANTES = new Map<Modo, Set<string>>();

/**
 * As teclas em que o direcional pode precisar de código: as das bordas (sem vizinho em algum
 * lado) e as letras com variantes (↑ abre a faixa). Nas demais o Vega move o foco sozinho, e
 * o tratador sai sem trabalho (com a faixa aberta ele sempre trata).
 */
export function precisaDeCodigo(modo: Modo, id: string): boolean {
  let ids = INTERESSANTES.get(modo);
  if (!ids) {
    ids = new Set(
      celulas(modo)
        .filter(
          (c) =>
            (modo === 'letras' && VARIANTES[c.valor ?? ''] !== undefined) ||
            (['cima', 'baixo'] as const).some((d) => !vizinho(modo, c.id, d)) ||
            (['esquerda', 'direita'] as const).some(
              (d) => !vizinho(modo, c.id, d),
            ),
        )
        .map((c) => c.id),
    );
    INTERESSANTES.set(modo, ids);
  }
  return ids.has(id);
}
