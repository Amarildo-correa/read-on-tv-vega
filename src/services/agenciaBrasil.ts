/** Leitura dos feeds RSS da Agência Brasil. */
import {FEEDS, urlDoFeed} from '../domain/catalogo';
import {juntarFeeds} from '../domain/materias';
import type {Materia} from '../domain/tipos';
import {lerXml} from './rss';

const TEMPO_LIMITE_MS = 15000;

async function lerFeed(feed: string): Promise<Materia[]> {
  const pedido = fetch(urlDoFeed(feed)).then(r => {
    if (!r.ok) {
      throw new Error('HTTP ' + r.status);
    }
    return r.text();
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    timer = setTimeout(() => rejeitar(new Error('tempo esgotado')), TEMPO_LIMITE_MS);
  });
  try {
    return lerXml(await Promise.race([pedido, limite]), feed);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/** Carga em curso ou concluída: o Início e a matéria usam a mesma. */
let carga: Promise<Materia[]> | null = null;

/** Feeds que falharam na última carga terminada, na ordem de `FEEDS`; null antes disso. */
let falhas: boolean[] | null = null;

/** Para o diagnóstico de "Relatar um problema". */
export const feedsQueFalharam = (): boolean[] | null => falhas;

/** Pede os 12 feeds em paralelo; um feed que falha é ignorado. */
async function pedirFeeds(): Promise<Materia[]> {
  const erros: string[] = [];
  const falhou = FEEDS.map(() => false);
  const feeds = await Promise.all(
    FEEDS.map((f, i) =>
      lerFeed(f).catch((e: unknown) => {
        falhou[i] = true;
        erros.push(e instanceof Error ? e.message : String(e));
        return [] as Materia[];
      }),
    ),
  );
  falhas = falhou;
  const materias = juntarFeeds(feeds);
  if (materias.length === 0) {
    throw new Error(erros[0] || 'nenhuma matéria');
  }
  return materias;
}

/** Matérias de todos os feeds, pedidas uma vez por sessão; se falhar, a próxima tenta de novo. */
export function carregarMaterias(): Promise<Materia[]> {
  if (!carga) {
    carga = pedirFeeds();
    carga.catch(() => {
      carga = null;
    });
  }
  return carga;
}

/** Matéria pelo id do guid, ou null se não estiver nos feeds. */
export function buscarMateria(id: string): Promise<Materia | null> {
  return carregarMaterias().then(
    todas => todas.find(m => m.id === id) ?? null,
  );
}
