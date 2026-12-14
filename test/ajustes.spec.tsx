import React from 'react';
import {DeviceEventEmitter} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import {TelaAjustes} from '../src/components/TelaAjustes';
import {EVENTO_FOCO} from '../src/app/foco';
import {MemoriaAjustes} from '../src/domain/ajustes';
import {AJUSTES} from '../src/domain/catalogo';
import {duracao} from '../src/theme/tokens';

const [som, , tema] = AJUSTES;

function montar(memoria = new MemoriaAjustes()) {
  const tela = render(
    <TelaAjustes
      titulo="Configurações"
      ajustes={AJUSTES}
      memoria={memoria}
      onFocar={jest.fn()}
    />,
    {createNodeMock: () => ({})},
  );
  const marcada = (id: string) =>
    tela.getByTestId(`opcao-${id}`).props.accessibilityState.checked;
  return {tela, memoria, marcada};
}

describe('Configurações', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('troca a coluna da direita quando o foco assenta num ajuste', () => {
    let tag = 100;
    // No `react-native`, `findNodeHandle` é um getter do índice.
    const handle = jest
      .spyOn(require('react-native'), 'findNodeHandle', 'get')
      .mockReturnValue(() => tag++);
    const {tela, memoria} = montar();
    expect(tela.getByText(som.titulo)).toBeTruthy();

    // Cada focável pede 3 tags; os ajustes registram primeiro: o 3º é o 106.
    act(() => {
      DeviceEventEmitter.emit(EVENTO_FOCO, 106);
    });
    expect(tela.queryByText(tema.titulo)).toBeNull();
    act(() => {
      jest.advanceTimersByTime(duracao.assentar);
    });
    expect(tela.getByText(tema.titulo)).toBeTruthy();
    expect(tela.getByText(tema.apoio)).toBeTruthy();
    expect(memoria.ultimo).toBe(2);
    handle.mockRestore();
  });

  it('o OK marca a opção e a escolha sobrevive à troca de destino', () => {
    const {tela, memoria, marcada} = montar();
    expect(marcada('ligado')).toBe(true);
    fireEvent.press(tela.getByTestId('opcao-desligado'));
    act(() => {
      jest.advanceTimersByTime(duracao.confirmar);
    });
    expect(marcada('desligado')).toBe(true);
    expect(marcada('ligado')).toBe(false);
    tela.unmount();
    expect(montar(memoria).marcada('desligado')).toBe(true);
  });
});
