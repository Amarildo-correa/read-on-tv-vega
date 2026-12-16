/** Histórico de pesquisa (por enquanto, só o que foi dito por voz). Puro, sem React. */

export interface ItemHistorico {
  /** Dado pelo servidor, crescente (1, 2, 3...): nunca se repete. */
  id: string;
  texto: string;
  /** Gravação que não rendeu texto (curta ou baixa demais): o `texto` é um aviso do servidor. */
  falha?: true;
}

/** Aviso (recado) de uma gravação em que o microfone não entregou som nenhum. */
export const TEXTO_SEM_SOM = 'Sem som: o microfone não captou nada';

/** Aviso (recado) de quando o PC que transcreve não respondeu à gravação. */
export const TEXTO_SERVIDOR_FORA =
  'Servidor fora do ar: não deu para transcrever a gravação';

/** Aviso (recado) de quando o PC não respondeu ao `Atualizar`. */
export const TEXTO_SEM_HISTORICO =
  'Servidor fora do ar: não deu para atualizar o histórico';

/** A lista que veio do servidor, só com os itens inteiros. */
export function lerHistorico(json: string | null): ItemHistorico[] {
  try {
    const dados: unknown = JSON.parse(json ?? '[]');
    return Array.isArray(dados)
      ? dados
          .filter(
            (d): d is ItemHistorico =>
              typeof d?.id === 'string' && typeof d?.texto === 'string',
          )
          .map(({id, texto, falha}) =>
            falha === true ? {id, texto, falha} : {id, texto},
          )
      : [];
  } catch {
    return [];
  }
}

/** Como o item aparece na tela e é falado: `id: texto`. */
export const rotuloDoItem = (item: ItemHistorico): string =>
  `${item.id}: ${item.texto}`;
