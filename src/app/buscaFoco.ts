/**
 * Para onde o foco vai na Busca quando a geometria do Vega não resolve: a faixa de variantes,
 * as bordas do teclado e a saída para o que estiver em volta. Puro, sem React.
 *
 * A regra é uma só: o que tem vizinho na grade fica com o foco cartesiano do Vega; onde não
 * há tecla naquela direção, vale a saída declarada (`Saidas`). Um item novo ao redor do
 * teclado (acima, abaixo, à direita) entra só pelo mapa de saídas.
 */
import {
  ehVariante,
  valorDe,
  VARIANTES,
  vizinho,
  vizinhoLateral,
  type Direcao,
  type Modo,
} from '../domain/busca';

/** Id de uma tecla no controle de foco. */
export const focoDaTecla = (id: string): string => `tecla:${id}`;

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
