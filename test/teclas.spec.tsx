import {renderHook} from '@testing-library/react-native';
import {useTVEventHandler} from '@amazon-devices/react-native-kepler';
// A regra pede `audio.privilege.settings.control`, que no SDK só ligar e desligar os sons exigem.
// eslint-disable-next-line @amazon-devices/kepler/api-privileges-check
import {AudioManager} from '@amazon-devices/keplerscript-audio-lib';
import {ControleFoco} from '../src/app/foco';
import {useTeclasRemoto} from '../src/app/teclas';
import {duracao} from '../src/theme/tokens';

const APERTA = 0;
const SOLTA = 1;
const ERRO = 15;

const tocados = AudioManager.playSystemSoundAsync as jest.Mock;

function montar(temAcao?: (direcao: string) => boolean) {
  const foco = new ControleFoco({handle: () => null, focar: () => {}});
  renderHook(() =>
    useTeclasRemoto({
      foco,
      temAcao,
      telaAtiva: () => true,
      aoNavegar: () => {},
    }),
  );
  const enviar = (useTVEventHandler as jest.Mock).mock.calls.at(-1)[0];
  const tecla = (eventType: string, eventKeyAction: number) =>
    enviar({eventType, eventKeyAction});
  return {foco, tecla};
}

beforeEach(() => {
  jest.useFakeTimers();
  // Cada teste começa longe do anterior, fora da janela de repetição do som.
  jest.advanceTimersByTime(1000);
  tocados.mockClear();
});
afterEach(() => jest.useRealTimers());

describe('som de borda', () => {
  it('toca uma vez quando o foco não sai do lugar, mesmo com o evento em dobro', () => {
    const {tecla} = montar();
    for (const acao of [APERTA, APERTA, SOLTA, SOLTA]) {
      tecla('up', acao);
    }
    jest.advanceTimersByTime(duracao.borda);
    expect(tocados.mock.calls).toEqual([[ERRO]]);
  });

  it('não toca se o foco chega a outro item, antes ou depois da soltura', () => {
    const {foco, tecla} = montar();
    tecla('down', APERTA);
    foco.recebeu('b');
    tecla('down', SOLTA);
    jest.advanceTimersByTime(duracao.borda);
    tecla('down', APERTA);
    tecla('down', SOLTA);
    foco.recebeu('c');
    jest.advanceTimersByTime(duracao.borda);
    expect(tocados).not.toHaveBeenCalled();
  });

  it('não toca na direção que tem outra ação', () => {
    const {tecla} = montar((direcao) => direcao === 'left');
    tecla('left', APERTA);
    tecla('left', SOLTA);
    jest.advanceTimersByTime(duracao.borda);
    expect(tocados).not.toHaveBeenCalled();
  });
});
