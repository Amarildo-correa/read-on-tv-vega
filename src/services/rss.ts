/**
 * Leitor mínimo de RSS. O Hermes não tem `DOMParser` e o Vega não oferece um leitor de XML,
 * então este módulo extrai só os campos que o app usa de cada `<item>`.
 */
import type {Materia} from '../domain/tipos';

const ENTIDADES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
  '&#39;': "'",
};

function decodificar(texto: string): string {
  return texto
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n: string) =>
      String.fromCharCode(parseInt(n, 16)),
    )
    .replace(/&(amp|lt|gt|quot|apos);|&#39;/g, m => ENTIDADES[m] ?? m);
}

/** Texto de um campo do item, ou '' se faltar. Aceita CDATA. */
export function campo(item: string, tag: string): string {
  const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(item);
  if (!m) {
    return '';
  }
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(m[1]);
  return (cdata ? cdata[1] : decodificar(m[1])).trim();
}

/** "1711481 at https://agenciabrasil.ebc.com.br" → "1711481"; '' se não houver número. */
export function idDoGuid(guid: string): string {
  const n = /^\d+/.exec(guid);
  return n ? n[0] : '';
}

/** Colchetes viram parênteses e espaços repetidos se juntam. */
export const limparTitulo = (t: string): string =>
  t.replace(/\[/g, '(').replace(/\]/g, ')').replace(/\s+/g, ' ');

/** Converte o XML de um feed em matérias. */
export function lerXml(xml: string, feed: string): Materia[] {
  const materias: Materia[] = [];
  const itens = xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? [];
  for (const it of itens) {
    materias.push({
      titulo: limparTitulo(campo(it, 'title')),
      id: idDoGuid(campo(it, 'guid')),
      imagem: campo(it, 'imagem-destaque'),
      data: Date.parse(campo(it, 'pubDate')),
      editoria: feed,
    });
  }
  return materias;
}
