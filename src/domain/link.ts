/** Deep link da Matéria. A base é declarada no manifest.toml; o `id` vai na consulta. */
const BASE = 'readontv://materia';

export function linkDaMateria(id: string): string {
  return `${BASE}?id=${id}`;
}

/** O `id` da matéria no link; `undefined` se a URL não é um link de matéria. */
export function idDoLink(url: string | null | undefined): string | undefined {
  return /^readontv:\/\/materia\/?\?id=(\d+)$/.exec(url ?? '')?.[1];
}
