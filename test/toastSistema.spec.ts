import {TurboModuleRegistry} from '@amazon-devices/keplerscript-turbomodule-api';
import {mostrarToast} from '../src/services/toastSistema';

jest.mock('@amazon-devices/keplerscript-turbomodule-api', () => ({
  TurboModuleRegistry: {get: jest.fn()},
}));

const get = TurboModuleRegistry.get as jest.Mock;

describe('toast do Fire TV', () => {
  it('publica como toast, com o botão de abrir o app', async () => {
    const post = jest.fn().mockResolvedValue({});
    get.mockReturnValue({post});
    await mostrarToast('Olá', 'Mundo');
    const conteudo = post.mock.calls[0][0];
    expect(conteudo).toMatchObject({mTitle: 'Olá', mDescription: 'Mundo'});
    expect(conteudo.mChannel.kind.kindDescriptor).toBe(5);
    expect(conteudo.mLaunchTargets[0].appUri).toBe(
      'pkg://com.readontv.vega.main',
    );
  });
  it('repete o título na descrição, que é obrigatória', async () => {
    const post = jest.fn().mockResolvedValue({});
    get.mockReturnValue({post});
    await mostrarToast('Olá', '');
    expect(post.mock.calls[0][0].mDescription).toBe('Olá');
  });
  it('falha se o app não tem o módulo', async () => {
    get.mockReturnValue(null);
    await expect(mostrarToast('Olá', '')).rejects.toThrow(
      'NotificationManager',
    );
  });
});
