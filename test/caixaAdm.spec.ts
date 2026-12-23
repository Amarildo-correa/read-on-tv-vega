import AsyncStorage from '@react-native-async-storage/async-storage';
import {CHAVE_CAIXA, VALIDADE_RECADO, guardarRecado, retirarRecado} from '../src/services/caixaAdm';

describe('caixa de notificações', () => {
  beforeEach(() => AsyncStorage.clear());

  it('entrega o recado uma vez só', async () => {
    await guardarRecado('Olá');
    expect(await retirarRecado()).toBe('Olá');
    expect(await retirarRecado()).toBe('');
  });
  it('descarta recado vencido', async () => {
    await AsyncStorage.setItem(
      CHAVE_CAIXA,
      JSON.stringify({texto: 'velho', quando: Date.now() - VALIDADE_RECADO - 1}),
    );
    expect(await retirarRecado()).toBe('');
  });
  it('ignora conteúdo estragado', async () => {
    await AsyncStorage.setItem(CHAVE_CAIXA, '{');
    expect(await retirarRecado()).toBe('');
  });
});
