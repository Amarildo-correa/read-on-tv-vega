import {FocoNativo} from '@amazon-devices/foco-nativo';
import {useKeplerAppStateManager} from '@amazon-devices/react-native-kepler';
import {renderHook} from '@testing-library/react-native';
import {useLimparFotos} from '../src/app/cacheFotos';

describe('limpeza das fotos', () => {
  it('só apaga quando o app vai para segundo plano', () => {
    const remove = jest.fn();
    const addEventListener = jest.fn((_evento, _ouvir) => ({remove}));
    const estado = {addEventListener};
    (useKeplerAppStateManager as jest.Mock).mockReturnValue(estado);
    const {unmount} = renderHook(() => useLimparFotos());
    expect(addEventListener).toHaveBeenCalledTimes(1);
    const [evento, ouvir] = addEventListener.mock.calls[0];
    expect(evento).toBe('change');

    ouvir('active');
    expect(FocoNativo.limparCacheDeFotos).not.toHaveBeenCalled();
    ouvir('background');
    expect(FocoNativo.limparCacheDeFotos).toHaveBeenCalledTimes(1);

    unmount();
    expect(remove).toHaveBeenCalled();
  });
});
