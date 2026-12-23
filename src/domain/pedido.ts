/**
 * Pedido de conteúdo vindo de fora da tela: da Alexa ou da busca do Fire TV (Content Launcher), ou
 * da fala transcrita (`app/voz.ts`). Puro: lê o pedido e acha as matérias.
 */
import {EDITORIAS} from './catalogo';
import {idDoLink} from './link';
import type {Materia} from './tipos';

export interface Pedido {
  /** `abrir` ("assista", "leia") vai direto à matéria, se só uma servir; `procurar` lista. */
  acao: 'abrir' | 'procurar';
  /** O que a pessoa disse; vazio quando o pedido vem do controle, só com o id. */
  texto: string;
  /** Id da matéria (o do `guid`), se o pedido o trouxe. */
  id?: string;
}

/** Um parâmetro do `IContentSearch`, já sem os getters. */
export interface ParametroBusca {
  tipo: number;
  valor: string;
  ids: {nome: string; valor: string}[];
}

/** `ContentSearchParamType.VIDEO`: traz a frase inteira da busca. */
const TIPO_VIDEO = 13;

/** O id pode vir puro (catálogo) ou como deep link (`launch_url`). */
const lerId = (valor: string): string | undefined =>
  /^\d+$/.test(valor) ? valor : idDoLink(valor);

/** O pedido do Content Launcher; `undefined` se ele não diz o que abrir nem o que procurar. */
export function pedidoDoLancador(
  parametros: ParametroBusca[],
  autoPlay: boolean,
): Pedido | undefined {
  const id = parametros
    .flatMap((p) => p.ids)
    .filter((i) => i.nome === 'amzn_id' || i.nome === 'launch_url')
    .map((i) => lerId(i.valor))
    .find((i) => i !== undefined);
  const comTexto = parametros.filter((p) => p.valor.trim() !== '');
  const texto = (
    comTexto.find((p) => p.tipo === TIPO_VIDEO) ?? comTexto[0]
  )?.valor.trim();
  if (id === undefined && texto === undefined) {
    return undefined;
  }
  return {acao: autoPlay ? 'abrir' : 'procurar', texto: texto ?? '', id};
}

/**
 * Só vale com "notícia", "matéria" ou "reportagem" logo depois do verbo: com o app aberto, a
 * pessoa também fala com a Alexa sobre outras coisas ("abra a Netflix").
 */
const FALA =
  /^(?:alexa[\s,.!]*)?(?:por favor[\s,]*)?(abra|abre|abrir|leia|lê|ler|procure|procura|procurar|busque|busca|buscar|pesquise|pesquisa|pesquisar|encontre|encontra|encontrar|ache|acha|achar|mostre|mostra|mostrar)\s+(?:(?:a|as|uma|umas)\s+)?(?:últimas\s+)?(?:notícias?|matérias?|reportagem|reportagens)\s+(?:(?:sobre|de|do|da|dos|das|em|com)\s+)?(.+)$/i;
const VERBO_ABRIR = /^(?:abr|le|lê)/i;
const NO_APP = /\s+(?:no|na|em|do)\s+(?:app\s+)?read on tv$/i;

/** O pedido numa fala transcrita; `undefined` se a fala não é sobre notícias. */
export function pedidoDaFala(fala: string): Pedido | undefined {
  const limpa = fala
    .trim()
    .replace(/[\s.,!?]+$/, '')
    .replace(NO_APP, '');
  const achado = FALA.exec(limpa);
  return achado
    ? {
        acao: VERBO_ABRIR.test(achado[1]) ? 'abrir' : 'procurar',
        texto: achado[2],
      }
    : undefined;
}

const ACENTOS: Record<string, string> = {
  á: 'a',
  à: 'a',
  â: 'a',
  ã: 'a',
  é: 'e',
  ê: 'e',
  í: 'i',
  ó: 'o',
  ô: 'o',
  õ: 'o',
  ú: 'u',
  ü: 'u',
  ç: 'c',
};

/** Palavras que não ajudam a achar uma matéria. */
const VAZIAS = new Set(
  (
    'a o e um uma de da do em no na com por para pra que sobre ' +
    'noticia materia reportagem ultima read on tv'
  ).split(' '),
);

/** Palavras sem acento, sem maiúsculas e sem o "s" do plural. */
const palavras = (texto: string): string[] =>
  texto
    .toLowerCase()
    .replace(/[^ -~]/g, (c) => ACENTOS[c] ?? ' ')
    .split(/[^a-z0-9]+/)
    .map((p) => p.replace(/s$/, ''))
    .filter((p) => p !== '');

/**
 * As matérias que mais combinam com o texto, na ordem da lista (a mais recente antes). Procura no
 * título e no nome da editoria; vale quem tem mais palavras do pedido, e pelo menos metade delas.
 */
export function acharMaterias(todas: Materia[], texto: string): Materia[] {
  const termos = [...new Set(palavras(texto))].filter((p) => !VAZIAS.has(p));
  if (termos.length === 0) {
    return [];
  }
  const pontos = todas.map((m) => {
    const alvo = new Set(
      palavras(`${m.titulo} ${EDITORIAS[m.editoria] ?? ''}`),
    );
    return termos.filter((t) => alvo.has(t)).length;
  });
  const melhor = Math.max(0, ...pontos);
  return melhor * 2 < termos.length || melhor === 0
    ? []
    : todas.filter((_, i) => pontos[i] === melhor);
}

export type Resposta =
  | {tipo: 'materia'; id: string}
  | {tipo: 'lista'; texto: string; materias: Materia[]}
  | {tipo: 'nada'; texto: string};

/** O que mostrar para o pedido, com as matérias que o app tem. */
export function responder(todas: Materia[], pedido: Pedido): Resposta {
  const {acao, texto, id} = pedido;
  if (id !== undefined && todas.some((m) => m.id === id)) {
    return {tipo: 'materia', id};
  }
  const materias = acharMaterias(todas, texto);
  if (materias.length === 0) {
    return {tipo: 'nada', texto};
  }
  return acao === 'abrir' && materias.length === 1
    ? {tipo: 'materia', id: materias[0].id}
    : {tipo: 'lista', texto, materias};
}
