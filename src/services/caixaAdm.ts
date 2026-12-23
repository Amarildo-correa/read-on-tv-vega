/**
 * Reserva do toast do sistema (toastSistema.ts). A mensagem do ADM chega numa tarefa sem tela; se o
 * Fire TV recusar o toast, ela guarda o recado aqui (AsyncStorage) e o app aberto o mostra.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CHAVE_CAIXA = 'adm:recado';

/** Recado mais velho que isto não é mostrado: o app estava fechado. */
export const VALIDADE_RECADO = 60000;

/** Guarda o recado; o mais novo substitui o anterior. */
export async function guardarRecado(texto: string): Promise<void> {
  await AsyncStorage.setItem(
    CHAVE_CAIXA,
    JSON.stringify({texto, quando: Date.now()}),
  );
}

/** Devolve o recado guardado e o apaga; vazio se não há recado recente. */
export async function retirarRecado(): Promise<string> {
  const guardado = await AsyncStorage.getItem(CHAVE_CAIXA);
  if (!guardado) {
    return '';
  }
  await AsyncStorage.removeItem(CHAVE_CAIXA);
  try {
    const {texto, quando} = JSON.parse(guardado);
    return typeof texto === 'string' && Date.now() - quando <= VALIDADE_RECADO
      ? texto
      : '';
  } catch {
    return '';
  }
}
