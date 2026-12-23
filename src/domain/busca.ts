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

/** Onde o foco fica ao fechar os resultados, ou se a busca não achou nada. */
export const TECLA_PESQUISAR = '4-2';

/** A grade inteira de um modo: 4 linhas de caracteres e a das ações de texto (calculada uma vez). */
export function grade(modo: Modo): LinhaGrade[] {
  return (CACHE_GRADE[modo] ??= montarGrade(modo));
}

const CACHE_GRADE: Partial<Record<Modo, LinhaGrade[]>> = {};

function montarGrade(modo: Modo): LinhaGrade[] {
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
      id: TECLA_PESQUISAR,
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
const VARIANTES_CACHE = new Map<string, Tecla>();

/** Com cache: o mesmo objeto para a mesma casa e valor, e o `memo` da `Tecla` se mantém. */
export function teclaVariante(i: number, valor: string | undefined): Tecla {
  const chave = `${i}|${valor ?? ''}`;
  let tecla = VARIANTES_CACHE.get(chave);
  if (!tecla) {
    tecla = {
      id: `v${i}`,
      rotulo: valor ? valor.toUpperCase() : '',
      aria: valor ? `Variante ${valor}` : '',
      acao: {tipo: 'char', valor: valor ?? ''},
      largura: 1,
    };
    VARIANTES_CACHE.set(chave, tecla);
  }
  return tecla;
}

/** A dica de uso que o leitor de tela fala depois do nome da tecla. */
export function dicaDe(tecla: Tecla): string {
  const {acao} = tecla;
  switch (acao.tipo) {
    case 'apagar':
      return 'Aperte OK para apagar a última letra.';
    case 'espaco':
      return 'Aperte OK para inserir um espaço.';
    case 'limpar':
      return 'Aperte OK para apagar todo o texto.';
    case 'modo':
      return 'Aperte OK para trocar o tipo de teclado.';
    case 'pesquisar':
      return 'Aperte OK para pesquisar.';
    default:
      if (ehVariante(tecla.id)) {
        return 'Aperte OK para digitar esta variante.';
      }
      return VARIANTES[acao.valor]
        ? 'Aperte OK para digitar. Para cima, escolhe uma variante acentuada.'
        : 'Aperte OK para digitar.';
  }
}

/** Linha e coluna de uma tecla da grade pelo id. */
export function posicaoDe(id: string): {linha: number; coluna: number} {
  const [l, c] = id.split('-').map(Number);
  return {linha: l, coluna: c};
}

/** Onde o foco entra no teclado: a primeira tecla. */
export const TECLA_ENTRADA = '0-0';

/** Onde o foco entra no teclado vindo do histórico (à direita): a ponta da 1ª linha. */
export const TECLA_BORDA = '0-7';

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

// --- Geometria: quem é vizinho de quem, para a navegação por código ---

export type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita';

/** Uma tecla da grade com a posição em células: `x` é a distância da borda esquerda. */
export interface Celula {
  id: string;
  linha: number;
  x: number;
  largura: number;
  /** O caractere que digita, ou '' se não for um (comandos). */
  valor: string;
}

const CACHE_CELULAS: Partial<Record<Modo, Celula[]>> = {};

/** As teclas de um modo com a posição de cada uma; o vazio da grade ocupa uma célula. */
export function celulas(modo: Modo): Celula[] {
  return (CACHE_CELULAS[modo] ??= grade(modo).flatMap((linha, l) => {
    let x = 0;
    const achadas: Celula[] = [];
    for (const tecla of linha) {
      const largura = tecla ? tecla.largura : 1;
      if (tecla) {
        achadas.push({
          id: tecla.id,
          linha: l,
          x,
          largura,
          valor: tecla.acao.tipo === 'char' ? tecla.acao.valor : '',
        });
      }
      x += largura;
    }
    return achadas;
  }));
}

const FOLGA = 0.001;

/** Entre as candidatas, a mais próxima do sentido: a de maior `x` à esquerda, a de menor à direita. */
function maisPerto(
  candidatas: Celula[],
  direcao: 'esquerda' | 'direita',
): Celula | undefined {
  return candidatas.sort((a, b) =>
    direcao === 'esquerda' ? b.x - a.x : a.x - b.x,
  )[0];
}

/** A tecla da mesma linha que vem antes (←) ou depois (→) de `o`, ou undefined. */
function naLinha(
  todas: Celula[],
  linha: number,
  o: Celula,
  direcao: 'esquerda' | 'direita',
): Celula | undefined {
  return maisPerto(
    todas.filter(
      (c) =>
        c.linha === linha &&
        (direcao === 'esquerda'
          ? c.x + c.largura <= o.x + FOLGA
          : c.x >= o.x + o.largura - FOLGA),
    ),
    direcao,
  );
}

/**
 * A tecla que o direcional alcança a partir de `id` dentro da grade, ou null na borda (ou no
 * vazio). ←/→ ficam na linha; ↑/↓ vão à tecla da linha vizinha sob o centro de `id`.
 */
export function vizinho(
  modo: Modo,
  id: string,
  direcao: Direcao,
): string | null {
  const todas = celulas(modo);
  const o = todas.find((c) => c.id === id);
  if (!o) {
    return null;
  }
  if (direcao === 'esquerda' || direcao === 'direita') {
    return naLinha(todas, o.linha, o, direcao)?.id ?? null;
  }
  const linha = o.linha + (direcao === 'cima' ? -1 : 1);
  const centro = o.x + o.largura / 2;
  return (
    todas.find(
      (c) => c.linha === linha && c.x <= centro && centro < c.x + c.largura,
    )?.id ?? null
  );
}

/**
 * Como `vizinho` para ←/→, mas, se a linha não tem tecla naquele lado (o vazio do fim da
 * linha do U), procura na linha de cima e depois na de baixo: do U vai-se ao &123.
 */
export function vizinhoLateral(
  modo: Modo,
  id: string,
  direcao: 'esquerda' | 'direita',
): string | null {
  const todas = celulas(modo);
  const o = todas.find((c) => c.id === id);
  if (!o) {
    return null;
  }
  for (const linha of [o.linha, o.linha - 1, o.linha + 1]) {
    const achada = naLinha(todas, linha, o, direcao);
    if (achada) {
      return achada.id;
    }
  }
  return null;
}

/** O caractere da tecla da grade `id` (a letra de uma faixa), ou ''. */
export function valorDe(modo: Modo, id: string): string {
  return celulas(modo).find((c) => c.id === id)?.valor ?? '';
}
