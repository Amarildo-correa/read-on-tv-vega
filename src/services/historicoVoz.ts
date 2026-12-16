/**
 * O histórico de voz, um só para o app inteiro: a gravação acontece em qualquer tela e a Busca
 * o mostra. Fica no AsyncStorage; sem ele, vale só até o app fechar.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Valor} from '../app/entrada';
import {
  acrescentar,
  lerHistorico,
  type ItemHistorico,
} from '../domain/historico';

export const CHAVE_HISTORICO = 'historico-voz';

export const historicoVoz = new Valor<ItemHistorico[]>([]);

let leitura: Promise<void> | null = null;

/** Lê o que está salvo, uma vez por sessão. */
export function carregarHistorico(): Promise<void> {
  return (leitura ??= AsyncStorage.getItem(CHAVE_HISTORICO)
    .then((json) => historicoVoz.definir(lerHistorico(json)))
    .catch((erro) => console.warn('histórico: falha ao ler', erro)));
}

/** Sem texto, entra um aviso: o de gravação ruim ou o `aviso` dado. */
export async function guardarNoHistorico(
  texto: string,
  aviso?: string,
): Promise<void> {
  // Depois da leitura, para não apagar o que já estava salvo.
  await carregarHistorico();
  const id = `${Date.now()}`;
  historicoVoz.definir(acrescentar(historicoVoz.ler(), id, texto, aviso));
  try {
    await AsyncStorage.setItem(
      CHAVE_HISTORICO,
      JSON.stringify(historicoVoz.ler()),
    );
  } catch (erro) {
    console.warn('histórico: falha ao gravar', erro);
  }
}
