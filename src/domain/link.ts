/** Deep links do app. As bases são declaradas no manifest.toml; o valor vai na consulta. */
const MATERIA = 'readontv://materia';
const BUSCA = 'readontv://search';

export function linkDaMateria(id: string): string {
  return `${MATERIA}?id=${id}`;
}

/** O `id` da matéria no link; `undefined` se a URL não é um link de matéria. */
export function idDoLink(url: string | null | undefined): string | undefined {
  return /^readontv:\/\/materia\/?\?id=(\d+)$/.exec(url ?? '')?.[1];
}

export function linkDaBusca(texto: string): string {
  return `${BUSCA}?q=${encodeURIComponent(texto)}`;
}

/** O texto pedido no link; `undefined` se a URL não é um link de busca, ou se vem vazio. */
export function buscaDoLink(
  url: string | null | undefined,
): string | undefined {
  const q = /^readontv:\/\/search\/?\?q=([^&#]*)/.exec(url ?? '')?.[1];
  if (q === undefined) {
    return undefined;
  }
  try {
    return decodeURIComponent(q.replace(/\+/g, ' ')).trim() || undefined;
  } catch {
    // `%` solto: não é um link válido.
    return undefined;
  }
}
