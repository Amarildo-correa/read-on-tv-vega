/* eslint-disable no-undef */
import {FocoNativo} from '@amazon-devices/foco-nativo';
import {CDN, prepararFontes} from '../src/services/fontes';

const registrar = FocoNativo.registrarFonte as jest.Mock;
const guardar = FocoNativo.guardarFonte as jest.Mock;

describe('fontes', () => {
  const pedido = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = pedido as unknown as typeof fetch;
    globalThis.FileReader = class {
      result = 'data:font/ttf;base64,QUJD';
      onload = () => {};
      readAsDataURL() {
        this.onload();
      }
    } as unknown as typeof FileReader;
  });

  it('não baixa o que já está nos dados', async () => {
    registrar.mockReturnValue(true);
    await prepararFontes();
    expect(pedido).not.toHaveBeenCalled();
  });

  it('baixa e guarda as três famílias', async () => {
    registrar.mockReturnValue(false);
    guardar.mockReturnValue(true);
    pedido.mockResolvedValue({ok: true, blob: () => Promise.resolve({})});
    await prepararFontes();
    expect(pedido).toHaveBeenCalledWith(`${CDN}Inter-Bold.ttf`);
    expect(pedido).toHaveBeenCalledTimes(3);
    expect(guardar).toHaveBeenCalledWith('Inter-Bold', 'QUJD');
  });

  it('uma falha de rede não derruba o app', async () => {
    registrar.mockReturnValue(false);
    pedido.mockRejectedValue(new Error('sem rede'));
    const erro = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(prepararFontes()).resolves.toBeUndefined();
    expect(guardar).not.toHaveBeenCalled();
    erro.mockRestore();
  });
});
