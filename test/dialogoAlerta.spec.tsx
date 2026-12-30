import React from 'react';
import {Modal} from 'react-native';
import {
  act,
  fireEvent,
  render,
  renderHook,
} from '@testing-library/react-native';
import {DialogoAlerta} from '../src/components/DialogoAlerta';
import {useDialogoSaida} from '../src/app/dialogoSaida';
import {ControleFoco} from '../src/app/foco';
import {duracao} from '../src/theme/tokens';

function montar(visivel = true) {
  const acoes = {
    onConfirmar: jest.fn(),
    onCancelar: jest.fn(),
    onAberto: jest.fn(),
  };
  const tela = render(
    <DialogoAlerta
      visivel={visivel}
      titulo="Sair?"
      mensagem="Mensagem"
      confirmar="Sair"
      {...acoes}
    />,
  );
  return {tela, acoes};
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('DialogoAlerta', () => {
  it('mostra título, mensagem e dois botões, com o foco inicial no Cancelar', () => {
    const {tela} = montar();
    expect(tela.getByText('Sair?')).toBeTruthy();
    expect(tela.getByText('Mensagem')).toBeTruthy();
    const preferido = tela
      .UNSAFE_getAllByProps({hasTVPreferredFocus: true})
      .map((no) => no.props.testID);
    expect(new Set(preferido)).toEqual(new Set(['dialogo-cancelar']));
    expect(tela.getByTestId('dialogo-confirmar')).toBeTruthy();
  });

  it('fechado, não mostra nada', () => {
    expect(montar(false).tela.queryByText('Sair?')).toBeNull();
  });

  it('Voltar equivale a Cancelar', () => {
    const {tela, acoes} = montar();
    act(() => tela.UNSAFE_getByType(Modal).props.onRequestClose());
    expect(acoes.onCancelar).toHaveBeenCalledTimes(1);
    fireEvent.press(tela.getByTestId('dialogo-cancelar'));
    act(() => jest.advanceTimersByTime(duracao.confirmar));
    expect(acoes.onCancelar).toHaveBeenCalledTimes(2);
    expect(acoes.onConfirmar).not.toHaveBeenCalled();
  });

  it('o outro botão confirma', () => {
    const {tela, acoes} = montar();
    fireEvent.press(tela.getByTestId('dialogo-confirmar'));
    act(() => jest.advanceTimersByTime(duracao.confirmar));
    expect(acoes.onConfirmar).toHaveBeenCalledTimes(1);
    expect(acoes.onCancelar).not.toHaveBeenCalled();
  });
});

describe('useDialogoSaida', () => {
  it('guarda quem tinha o foco ao abrir e o devolve ao fechar', () => {
    const foco = new ControleFoco({handle: () => 1, focar: jest.fn()});
    const {result} = renderHook(() => useDialogoSaida(foco));
    foco.recebeu('cartao:7');
    act(() => result.current.abrir());
    expect(result.current.visivel).toBe(true);
    expect(result.current.estaAberto()).toBe(true);
    foco.perdeu('cartao:7');
    let origem: string | null = null;
    act(() => {
      origem = result.current.fechar();
    });
    expect(origem).toBe('cartao:7');
    expect(result.current.visivel).toBe(false);
    expect(result.current.estaAberto()).toBe(false);
  });
});
