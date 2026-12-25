/* eslint-disable no-undef */
import {enviarRegistro} from '../src/services/registroAdm';

describe('envio do ID de registro', () => {
  const pedido = jest.fn(() => Promise.resolve({ok: true} as Response));

  beforeEach(() => {
    pedido.mockClear();
    globalThis.fetch = pedido as unknown as typeof fetch;
  });

  it('não envia nada sem endereço', async () => {
    await enviarRegistro('abc', '');
    expect(pedido).not.toHaveBeenCalled();
  });

  it('envia o ID em JSON', async () => {
    await enviarRegistro('abc', 'https://exemplo.test/registrar');
    expect(pedido).toHaveBeenCalledWith('https://exemplo.test/registrar', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: '{"id":"abc"}',
    });
  });
});
