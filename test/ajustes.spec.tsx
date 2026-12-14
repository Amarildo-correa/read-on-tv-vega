import React from 'react';
import {
  act,
  fireEvent,
  render,
  renderHook,
} from '@testing-library/react-native';
import {useAjustes} from '../src/app/ajustes';
import {TelaAjustes} from '../src/components/TelaAjustes';
import {ajustesDe, valorDe} from '../src/domain/ajustes';
import {SECOES_AJUSTES} from '../src/domain/catalogo';
import {duracao} from '../src/theme/tokens';

const [, , tema] = ajustesDe(SECOES_AJUSTES);

describe('Configurações', () => {
  it('mostra o valor de cada ajuste e abre pelo OK', () => {
    jest.useFakeTimers();
    const onAbrir = jest.fn();
    const tela = render(
      <TelaAjustes
        titulo="Configurações"
        secoes={SECOES_AJUSTES}
        escolhas={{animacoes: 'desligadas'}}
        onAbrir={onAbrir}
        onFocar={jest.fn()}
      />,
    );
    const rotulo = (id: string) =>
      tela.getByTestId(`ajuste-${id}`).props.accessibilityLabel;
    expect(rotulo('som')).toBe('Som de navegação: Ligado');
    expect(rotulo('animacoes')).toBe('Animações: Desligadas');
    expect(rotulo('tema')).toBe('Tema: Escuro');
    fireEvent.press(tela.getByTestId('ajuste-tema'));
    jest.advanceTimersByTime(duracao.confirmar);
    expect(onAbrir).toHaveBeenCalledWith(tema);
    jest.useRealTimers();
  });

  it('o painel abre na opção que vale e guarda a escolhida', () => {
    const {result} = renderHook(() => useAjustes());
    act(() => result.current.abrir(tema));
    expect(result.current.noPainel()).toEqual({
      ajuste: 'tema',
      opcao: 'escuro',
    });
    act(() => {
      result.current.guardar('tema', 'claro');
      result.current.fechar();
    });
    expect(result.current.noPainel()).toBeNull();
    expect(valorDe(tema, result.current.escolhas)).toBe('claro');
  });

  it('o → só abre se o foco já estava no item quando foi apertado', () => {
    jest.useFakeTimers();
    jest.setSystemTime(1000);
    const {result} = renderHook(() => useAjustes());
    act(() => result.current.lembrar('tema'));
    // O próprio → trouxe o foco: apertado antes de ele chegar.
    act(() => result.current.abrirPelaDireita(SECOES_AJUSTES, 990));
    expect(result.current.noPainel()).toBeNull();
    act(() => result.current.abrirPelaDireita(SECOES_AJUSTES, 2000));
    expect(result.current.noPainel()).toEqual({
      ajuste: 'tema',
      opcao: 'escuro',
    });
    jest.useRealTimers();
  });
});
