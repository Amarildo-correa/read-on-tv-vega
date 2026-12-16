/** Teclado da Busca: o desenho das teclas e o que cada uma faz ao texto. Puro, sem React. */

/** Quantos caracteres cabem no texto (três linhas no tamanho de título). */
export const LIMITE_TEXTO = 60;

/** Colunas da grade, em células. */
export const COLUNAS = 8;

export type Modo = 'letras' | 'numeros';

export type AcaoTecla =
  | {tipo: 'char'; valor: string}
  | {tipo: 'apagar'}
  | {tipo: 'espaco'}
  | {tipo: 'limpar'}
  | {tipo: 'modo'}
  | {tipo: 'pesquisar'};

export interface Tecla {
  /** Id fixo pela posição (`linha-coluna`): o foco continua na tecla quando o modo troca. */
  id: string;
  /** Texto na tecla; '' se ela só tem ícone. */
  rotulo: string;
  /** O que o leitor de tela diz. */
  aria: string;
  acao: AcaoTecla;
  /** Largura em células da grade. */
  largura: number;
}

const char = (id: string, c: string, aria?: string): Tecla => ({
  id,
  rotulo: c.toUpperCase(),
  aria: aria ?? `Letra ${c.toUpperCase()}`,
  acao: {tipo: 'char', valor: c},
  largura: 1,
});

const simbolo = (id: string, c: string, nome: string): Tecla =>
  char(id, c, nome);

const NOMES_SIMBOLO: Record<string, string> = {
  '.': 'Ponto',
  '?': 'Interrogação',
  '!': 'Exclamação',
  '@': 'Arroba',
  '#': 'Cerquilha',
  $: 'Cifrão',
  '%': 'Por cento',
  '&': 'E comercial',
  '+': 'Mais',
  '(': 'Abre parênteses',
  ')': 'Fecha parênteses',
  '[': 'Abre colchetes',
  ']': 'Fecha colchetes',
  '/': 'Barra',
  ':': 'Dois pontos',
  _: 'Sublinhado',
  '"': 'Aspas',
  '-': 'Hífen',
  "'": 'Apóstrofo',
};

/** Linhas de 7 caracteres; a 8ª coluna é das teclas de comando. */
const LETRAS = ['abcdefg', 'hijklmn', 'opqrstu', "vwxyz-'"];
const NUMEROS = ['123&#()', '456@!?:', '789.-_"', '0/$%+[]'];

function linhaDeChars(modo: Modo, l: number): Tecla[] {
  const fonte = (modo === 'letras' ? LETRAS : NUMEROS)[l];
  return [...fonte].map((c, i) => {
    const id = `${l}-${i}`;
    if (/[0-9]/.test(c)) {
      return char(id, c, `Número ${c}`);
    }
    return /[a-z]/.test(c) ? char(id, c) : simbolo(id, c, NOMES_SIMBOLO[c]);
  });
}

/** Teclas de comando da 8ª coluna: Apagar na 1ª linha, a troca de modo na 2ª. */
function comando(modo: Modo, l: number): Tecla | null {
  if (l === 0) {
    return {
      id: `${l}-7`,
      rotulo: '',
      aria: 'Apagar',
      acao: {tipo: 'apagar'},
      largura: 1,
    };
  }
  if (l === 1) {
    return {
      id: `${l}-7`,
      rotulo: modo === 'letras' ? '&123' : 'ABC',
      aria: modo === 'letras' ? 'Teclado de números' : 'Teclado de letras',
      acao: {tipo: 'modo'},
      largura: 1,
    };
  }
  return null;
}

/** Cada linha tem as teclas e, onde não há tecla, um vazio (`null`) de uma célula. */
export type LinhaGrade = (Tecla | null)[];

/** A grade inteira de um modo: 4 linhas de caracteres e a das ações de texto. */
export function grade(modo: Modo): LinhaGrade[] {
  const linhas: LinhaGrade[] = [0, 1, 2, 3].map((l) => [
    ...linhaDeChars(modo, l),
    comando(modo, l),
  ]);
  linhas.push([
    {
      id: '4-0',
      rotulo: 'ESPAÇO',
      aria: 'Espaço',
      acao: {tipo: 'espaco'},
      largura: 2.5,
    },
    {
      id: '4-1',
      rotulo: 'LIMPAR',
      aria: 'Limpar tudo',
      acao: {tipo: 'limpar'},
      largura: 2,
    },
    {
      id: '4-2',
      rotulo: 'PESQUISAR',
      aria: 'Pesquisar',
      acao: {tipo: 'pesquisar'},
      largura: 2.75,
    },
  ]);
  return linhas;
}

/** Variantes acentuadas de uma letra (como no YouTube): a faixa abre sobre a tecla em foco. */
export const VARIANTES: Record<string, string[]> = {
  a: ['á', 'ã', 'à', 'â', 'ª'],
  e: ['é', 'ê'],
  i: ['í'],
  o: ['ó', 'º', 'ô', 'õ', 'ö'],
  u: ['ú', 'ü'],
  c: ['ç'],
};

/** O máximo de variantes de uma letra: quantas casas a faixa tem. */
export const CASAS_FAIXA = 5;

/** Id das casas da faixa: `v0`, `v1`... (as teclas da grade são `linha-coluna`). */
export const ehVariante = (id: string): boolean => id[0] === 'v';

/** A casa da faixa como tecla: o rótulo em maiúscula, como no YouTube, e digita em minúscula. */
export function teclaVariante(i: number, valor: string | undefined): Tecla {
  return {
    id: `v${i}`,
    rotulo: valor ? valor.toUpperCase() : '',
    aria: valor ? `Variante ${valor}` : '',
    acao: {tipo: 'char', valor: valor ?? ''},
    largura: 1,
  };
}

/** Linha e coluna de uma tecla da grade pelo id. */
export function posicaoDe(id: string): {linha: number; coluna: number} {
  const [l, c] = id.split('-').map(Number);
  return {linha: l, coluna: c};
}

/** Onde o foco entra no teclado: a primeira tecla. */
export const TECLA_ENTRADA = '0-0';

/** O texto depois de uma tecla de edição; as outras (modo, pesquisar) o deixam como está. */
export function aplicar(texto: string, acao: AcaoTecla): string {
  switch (acao.tipo) {
    case 'char':
      return texto.length < LIMITE_TEXTO ? texto + acao.valor : texto;
    case 'espaco':
      // Sem espaço no começo nem dois seguidos.
      return texto === '' || texto.endsWith(' ') || texto.length >= LIMITE_TEXTO
        ? texto
        : texto + ' ';
    case 'apagar':
      return texto.slice(0, -1);
    case 'limpar':
      return '';
    default:
      return texto;
  }
}

/** O que o leitor de tela diz do texto digitado. */
export function descreverTexto(texto: string): string {
  return texto === '' ? 'Nada digitado' : `Texto digitado: ${texto}`;
}
