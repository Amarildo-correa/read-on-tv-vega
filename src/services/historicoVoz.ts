/**
 * O histórico de voz vem só do servidor no PC (`GET /historico`, o mesmo para o VVD e o Stick):
 * o app não o guarda. Cada abertura começa vazia, e quem o pede é o botão Atualizar da Busca.
 */
import {lerHistorico, type ItemHistorico} from '../domain/historico';

/** Onde o PC (porta encaminhada ao aparelho) entrega o histórico. */
const URL_HISTORICO = 'http://localhost:8099/historico';
const ESPERA_SERVIDOR_MS = 3000;

/** A lista do servidor, do mais novo ao mais antigo; null se ele não respondeu. */
export async function buscarHistorico(): Promise<ItemHistorico[] | null> {
  let limite: ReturnType<typeof setTimeout> | null = null;
  try {
    const resposta = await Promise.race([
      fetch(URL_HISTORICO),
      new Promise<never>((_, rejeitar) => {
        limite = setTimeout(
          () => rejeitar(new Error('sem resposta')),
          ESPERA_SERVIDOR_MS,
        );
      }),
    ]);
    return resposta.ok ? lerHistorico(await resposta.text()) : null;
  } catch {
    return null;
  } finally {
    if (limite) {
      clearTimeout(limite);
    }
  }
}
