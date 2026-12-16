/** Histórico de pesquisa (por enquanto, só o que foi dito por voz). Puro, sem React. */

export interface ItemHistorico {
  /** Fixo: o foco continua no item quando chega outro acima dele. */
  id: string;
  texto: string;
  /** Gravação que não rendeu texto (curta ou baixa demais) ou que não chegou ao servidor: o `texto` é um aviso. */
  falha?: true;
}

/** O aviso de uma gravação que não deu para entender. */
export const TEXTO_GRAVACAO_RUIM =
  'Não deu para entender: áudio curto ou baixo demais';

/** O aviso de quando o PC que transcreve não respondeu. */
export const TEXTO_SERVIDOR_FORA =
  'Servidor fora do ar: não deu para transcrever a gravação';

export const LIMITE_HISTORICO = 20;

/**
 * Põe o texto no topo e descarta os mais antigos além do limite. Sem texto, entra o aviso (por
 * padrão, o de gravação ruim): a pessoa precisa ver que o áudio chegou e não rendeu nada.
 */
export function acrescentar(
  lista: ItemHistorico[],
  id: string,
  texto: string,
  aviso: string = TEXTO_GRAVACAO_RUIM,
): ItemHistorico[] {
  const limpo = texto.replace(/\s+/g, ' ').trim();
  const item: ItemHistorico =
    limpo === '' ? {id, texto: aviso, falha: true} : {id, texto: limpo};
  return [item, ...lista].slice(0, LIMITE_HISTORICO);
}

/** O que veio do armazenamento, só com os itens inteiros. */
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
