import type {CartaoVisao, Linha} from './tipos';

export interface JanelaAdiante {
  /** Primeira linha ainda não montada, contada a partir da focada. */
  primeiraLinha: number;
  linhas: number;
  /** Primeiro cartão ainda não montado, contado a partir do focado. */
  primeiroCartao: number;
  cartoes: number;
}

/**
 * Fotos que o usuário ainda vai alcançar e que as listas não montaram: os próximos cartões da
 * linha focada e, nas linhas de baixo, os cartões a partir de onde cada uma vai abrir.
 */
export function fotosAdiante(
  linhas: Linha<CartaoVisao>[],
  linha: number,
  coluna: number,
  colunaInicial: (linhaId: string) => number,
  janela: JanelaAdiante,
): string[] {
  const inicio = coluna + janela.primeiroCartao;
  const cartoes =
    linhas[linha]?.itens.slice(inicio, inicio + janela.cartoes) ?? [];

  const primeira = linha + janela.primeiraLinha;
  for (const abaixo of linhas.slice(primeira, primeira + janela.linhas)) {
    const de = colunaInicial(abaixo.id);
    cartoes.push(...abaixo.itens.slice(de, de + janela.cartoes));
  }

  return cartoes.map((c) => c.imagem).filter((url) => url !== '');
}
