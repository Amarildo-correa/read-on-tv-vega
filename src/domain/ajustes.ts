/** Configurações: os valores, guardados enquanto o app está aberto, e a posição na tela. */
import type {Ajuste} from './tipos';

export type Escolhas = Record<string, string>;

/**
 * Id da opção que vale: a escolhida, ou a 1ª (também se a salva já não existe); '' sem opções.
 */
export const valorDe = (ajuste: Ajuste, escolhas: Escolhas): string =>
  (ajuste.opcoes.find((o) => o.id === escolhas[ajuste.id]) ?? ajuste.opcoes[0])
    ?.id ?? '';

/**
 * Numa escolha múltipla, o salvo são os ids desmarcados, separados por vírgula: assim uma
 * opção nova no catálogo já chega marcada.
 */
export const marcadasDe = (ajuste: Ajuste, escolhas: Escolhas): string[] => {
  const fora = (escolhas[ajuste.id] ?? '').split(',');
  return ajuste.opcoes.map((o) => o.id).filter((id) => fora.indexOf(id) === -1);
};

/** O valor a salvar depois do OK numa opção. A última marcada não desmarca. */
export function escolhaDe(
  ajuste: Ajuste,
  escolhas: Escolhas,
  opcao: string,
): string {
  if (!ajuste.multipla) {
    return opcao;
  }
  const antes = marcadasDe(ajuste, escolhas);
  let depois =
    antes.indexOf(opcao) === -1
      ? [...antes, opcao]
      : antes.filter((id) => id !== opcao);
  if (depois.length === 0) {
    depois = antes;
  }
  return ajuste.opcoes
    .map((o) => o.id)
    .filter((id) => depois.indexOf(id) === -1)
    .join(',');
}

/**
 * O que o Início precisa saber da tela, mais as escolhas, que sobrevivem à troca de destino.
 * Não é estado do React: quem muda a tela é ela mesma.
 */
export class MemoriaAjustes {
  escolhas: Escolhas = {};
  /** Resolve quando as escolhas salvas já entraram em `escolhas`. */
  pronta: Promise<void> = Promise.resolve();
  /** Índice do ajuste focado; volta ao primeiro quando a tela sai. */
  ultimo = 0;
  /** O foco está na coluna das opções: o Voltar o devolve ao ajuste. */
  naOpcao = false;

  /** O que foi marcado antes de a leitura chegar vale mais que o salvo. */
  carregar(salvas: Promise<Escolhas>) {
    this.pronta = salvas.then((lidas) => {
      this.escolhas = {...lidas, ...this.escolhas};
    });
  }

  recomecar() {
    this.ultimo = 0;
    this.naOpcao = false;
  }
}
