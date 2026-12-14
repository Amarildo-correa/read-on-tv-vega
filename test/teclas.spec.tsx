import {renderHook} from '@testing-library/react-native';
import {useTVEventHandler} from '@amazon-devices/react-native-kepler';
import {FocoNativo} from '@amazon-devices/foco-nativo';
import {useTeclasRemoto} from '../src/app/teclas';

const APERTA = 0;
const SOLTA = 1;
const tocados = FocoNativo.tocar as jest.Mock;

function montar() {
  const aoNavegar = jest.fn();
  const aoDireita = jest.fn();
  renderHook(() =>
    useTeclasRemoto({telaAtiva: () => true, aoNavegar, aoDireita}),
  );
  const enviar = (useTVEventHandler as jest.Mock).mock.calls.at(-1)[0];
  const tecla = (eventType: string, eventKeyAction: number) =>
    enviar({eventType, eventKeyAction});
  return {tecla, aoNavegar, aoDireita};
}

beforeEach(() => {
  jest.useFakeTimers();
  tocados.mockClear();
});
afterEach(() => jest.useRealTimers());

describe('direcional', () => {
  it('não toca som pelo JS, nem com o foco parado (sem som de borda)', async () => {
    const {tecla, aoNavegar} = montar();
    for (const acao of [APERTA, APERTA, SOLTA, SOLTA]) {
      tecla('up', acao);
    }
    await jest.advanceTimersByTimeAsync(1000);
    expect(tocados).not.toHaveBeenCalled();
    expect(aoNavegar).toHaveBeenCalled();
  });

  it('entrega o → uma vez, com a hora do 1º aperto', () => {
    const {tecla, aoDireita} = montar();
    jest.setSystemTime(1000);
    tecla('right', APERTA);
    jest.setSystemTime(1200);
    tecla('right', APERTA);
    tecla('right', SOLTA);
    tecla('right', SOLTA);
    expect(aoDireita.mock.calls).toEqual([[1000]]);
  });
});
