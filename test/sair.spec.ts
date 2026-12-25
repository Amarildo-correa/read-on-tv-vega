import {BackHandler, Linking} from 'react-native';
import {ESPERA_SAIDA_MS, irParaInicio} from '../src/app/sair';

function preparar(abrir: () => Promise<unknown>) {
  jest.useFakeTimers();
  let ouvir: (estado: string) => void = () => {};
  const remove = jest.fn();
  const app: any = {
    addEventListener: (_: string, f: any) => {
      ouvir = f;
      return {remove};
    },
  };
  const inicio = jest
    .spyOn(Linking, 'openURL')
    .mockReset()
    .mockImplementation(abrir as any);
  const sair = jest
    .spyOn(BackHandler, 'exitApp')
    .mockReset()
    .mockImplementation(() => {});
  irParaInicio(app);
  return {inicio, sair, remove, sairDaTela: () => ouvir('background')};
}

test('saiu da tela: não encerra', async () => {
  const t = preparar(() => Promise.resolve());
  t.sairDaTela();
  await jest.advanceTimersByTimeAsync(ESPERA_SAIDA_MS * 2);
  expect(t.sair).not.toHaveBeenCalled();
  expect(t.remove).toHaveBeenCalled();
});

test('endereço aceito, mas o app continua na tela: encerra após a espera', async () => {
  const t = preparar(() => Promise.resolve());
  await jest.advanceTimersByTimeAsync(ESPERA_SAIDA_MS - 1);
  expect(t.sair).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(t.sair).toHaveBeenCalledTimes(1);
});

test('launcher do Stick recusado: tenta o do VVD', async () => {
  let vez = 0;
  const t = preparar(() =>
    vez++ ? Promise.resolve() : Promise.reject(new Error('recusado')),
  );
  await jest.advanceTimersByTimeAsync(0);
  expect(t.inicio.mock.calls.map((c) => c[0])).toEqual([
    'pkg://com.amazon.smplighthouse.launcher.main',
    'pkg://com.amazon.keplerlauncherapp.main',
  ]);
  expect(t.sair).not.toHaveBeenCalled();
});

test('os dois recusados: encerra na hora, uma vez só', async () => {
  const t = preparar(() => Promise.reject(new Error('recusado')));
  await jest.advanceTimersByTimeAsync(0);
  expect(t.sair).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(ESPERA_SAIDA_MS * 2);
  expect(t.sair).toHaveBeenCalledTimes(1);
});
