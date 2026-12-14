/**
 * As escolhas de Configurações no armazenamento do aparelho (AsyncStorage: chave e valor, sem
 * criptografia). Uma falha não derruba nada: sem leitura vale o padrão, e sem gravação a
 * escolha vale só até o app fechar.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {Escolhas} from '../domain/ajustes';

export const CHAVE_AJUSTES = 'ajustes';

export async function lerEscolhas(): Promise<Escolhas> {
  try {
    const texto = await AsyncStorage.getItem(CHAVE_AJUSTES);
    console.warn('preferências: lido', texto);
    const dados: unknown = texto ? JSON.parse(texto) : null;
    return dados !== null && typeof dados === 'object'
      ? (dados as Escolhas)
      : {};
  } catch (erro) {
    console.warn('preferências: falha ao ler', erro);
    return {};
  }
}

export async function gravarEscolhas(escolhas: Escolhas): Promise<void> {
  try {
    await AsyncStorage.setItem(CHAVE_AJUSTES, JSON.stringify(escolhas));
    console.warn('preferências: gravado', JSON.stringify(escolhas));
  } catch (erro) {
    // Fica só na memória.
    console.warn('preferências: falha ao gravar', erro);
  }
}
