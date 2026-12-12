/**
 * Memória de posição: em que linha e em que cartão o usuário estava em cada aba. As listas
 * são virtualizadas e desmontam ao trocar de aba ou de destino; ao voltar, elas já nascem
 * na posição guardada, sem rolar do começo.
 */
export interface Posicao {
  linha: number;
  /** Id do cartão, que é também a identidade dele no controle de foco. */
  cartao: string;
}

export class MemoriaPosicao {
  private porAba: Record<string, Posicao> = {};
  private colunas: Record<string, number> = {};

  guardar(
    aba: string,
    linha: number,
    linhaId: string,
    coluna: number,
    cartao: string,
  ) {
    this.porAba[aba] = {linha, cartao};
    this.colunas[linhaId] = coluna;
  }

  posicao(aba: string): Posicao | undefined {
    return this.porAba[aba];
  }

  /** Índice do cartão em que a linha estava; 0 se ela ainda não foi visitada. */
  coluna(linhaId: string): number {
    return this.colunas[linhaId] ?? 0;
  }
}
