/**
 * Recados de quem não está numa tela (a gravação de voz, na raiz do app): o Início os mostra no
 * mesmo toast dos seus próprios avisos.
 */
type Ouvinte = (texto: string) => void;

const ouvintes = new Set<Ouvinte>();

/** Quem mostra os recados; devolve como parar de ouvir. */
export function ouvirAvisos(ouvinte: Ouvinte): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function avisarDeFora(texto: string): void {
  ouvintes.forEach((o) => o(texto));
}
