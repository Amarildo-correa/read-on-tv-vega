/** Histórico de pesquisa (por enquanto, só o que foi dito por voz). Puro, sem React. */

export interface ItemHistorico {
  /** Fixo: o foco continua no item quando chega outro acima dele. */
  id: string;
  texto: string;
}

export const LIMITE_HISTORICO = 20;

/** Põe o texto no topo e descarta os mais antigos além do limite. Vazio não entra. */
export function acrescentar(
  lista: ItemHistorico[],
  id: string,
  texto: string,
): ItemHistorico[] {
  const limpo = texto.replace(/\s+/g, ' ').trim();
  return limpo === ''
    ? lista
    : [{id, texto: limpo}, ...lista].slice(0, LIMITE_HISTORICO);
}

/** O que veio do armazenamento, só com os itens inteiros. */
export function lerHistorico(json: string | null): ItemHistorico[] {
  try {
    const dados: unknown = JSON.parse(json ?? '[]');
    return Array.isArray(dados)
      ? dados.filter(
          (d): d is ItemHistorico =>
            typeof d?.id === 'string' && typeof d?.texto === 'string',
        )
      : [];
  } catch {
    return [];
  }
}
