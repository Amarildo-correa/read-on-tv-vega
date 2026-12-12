/** Texto de um erro capturado, para mostrar na tela. */
export const mensagemDeErro = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);
