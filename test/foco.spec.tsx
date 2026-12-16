import {act, renderHook} from '@testing-library/react-native';
import type {View} from 'react-native';
import {useEscolhaAdiada} from '../src/app/escolha';
import {ControleFoco} from '../src/app/foco';
import {MemoriaPosicao} from '../src/domain/memoria';
import {duracao} from '../src/theme/tokens';

const no = (tag: number) => ({tag} as unknown as View);

/** Plataforma falsa: `focar` só anota; quem dá o foco (ou não) é o teste. */
function montar() {
  const pedidos: number[] = [];
  const controle = new ControleFoco({
    handle: (v) => (v as unknown as {tag: number}).tag,
    focar: (h) => pedidos.push(h),
  });
  return {controle, pedidos};
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('ControleFoco', () => {
  it('repete o pedido ignorado pela plataforma até o foco ser confirmado', () => {
    const {controle, pedidos} = montar();
    controle.registrar('a', no(1));
    controle.pedir('a');
    jest.advanceTimersByTime(duracao.focoTentativa * 2);
    expect(pedidos).toEqual([1, 1, 1]);
    controle.recebeu('a');
    jest.advanceTimersByTime(duracao.focoLimite);
    expect(pedidos).toHaveLength(3);
  });

  it('pede de novo se o foco cai logo depois de pegar (fim da transição)', () => {
    const {controle, pedidos} = montar();
    controle.registrar('a', no(1));
    controle.pedir('a');
    controle.recebeu('a');
    jest.advanceTimersByTime(duracao.focoTentativa);
    controle.perdeu('a');
    jest.advanceTimersByTime(duracao.focoTentativa);
    expect(pedidos).toEqual([1, 1]);
  });

  it('espera o alvo montar e desiste no prazo', () => {
    const {controle, pedidos} = montar();
    controle.pedir('a');
    jest.advanceTimersByTime(500);
    expect(pedidos).toEqual([]);
    controle.registrar('a', no(1));
    expect(pedidos).toEqual([1]);
    jest.advanceTimersByTime(duracao.focoLimite * 2);
    const total = pedidos.length;
    jest.advanceTimersByTime(duracao.focoLimite);
    expect(pedidos).toHaveLength(total);
  });

  it('não disputa o foco com o usuário: foco em outro lugar cancela o pedido', () => {
    const {controle, pedidos} = montar();
    controle.registrar('a', no(1));
    controle.pedir('a');
    controle.recebeu('b');
    jest.advanceTimersByTime(duracao.focoLimite);
    expect(pedidos).toEqual([1]);
  });

  it('view reciclada: a saída do registro antigo não apaga o novo', () => {
    const {controle} = montar();
    const velho = no(1);
    const novo = no(2);
    controle.registrar('a', velho);
    controle.registrar('a', novo);
    controle.esquecer('a', velho);
    expect(controle.no('a')).toBe(novo);
  });

  it('rede de segurança só age com o foco em lugar nenhum', () => {
    const {controle} = montar();
    const recuperar = jest.fn();
    controle.registrar('a', no(1));
    controle.recebeu('a');
    controle.conferir(recuperar);
    jest.advanceTimersByTime(duracao.trocaFoco);
    expect(recuperar).not.toHaveBeenCalled();
    // Entre dois itens: perde um e recebe o outro antes da conferência.
    controle.conferir(recuperar);
    controle.perdeu('a');
    controle.recebeu('b');
    jest.advanceTimersByTime(duracao.trocaFoco);
    expect(recuperar).not.toHaveBeenCalled();
    controle.perdeu('b');
    controle.conferir(recuperar);
    jest.advanceTimersByTime(duracao.trocaFoco);
    expect(recuperar).toHaveBeenCalledTimes(1);
  });

  it('componente focado que desmonta sem onBlur conta como foco perdido', () => {
    const {controle} = montar();
    const recuperar = jest.fn();
    const a = no(1);
    controle.registrar('a', a);
    controle.recebeu('a');
    controle.esquecer('a', a);
    controle.conferir(recuperar);
    jest.advanceTimersByTime(duracao.trocaFoco);
    expect(recuperar).toHaveBeenCalledTimes(1);
  });
});

describe('useEscolhaAdiada', () => {
  it('a vista acompanha o foco; só a última escolha é aplicada', () => {
    const {result} = renderHook(() => useEscolhaAdiada<number>(1, 240));
    act(() => result.current.escolher(2));
    act(() => jest.advanceTimersByTime(200));
    act(() => result.current.escolher(3));
    expect(result.current).toMatchObject({vista: 3, aplicada: 1});
    act(() => jest.advanceTimersByTime(240));
    expect(result.current.aplicada).toBe(3);
  });

  it('aplicarJa antecipa a pendente e diz se havia uma', () => {
    const {result} = renderHook(() => useEscolhaAdiada<number>(1, 240));
    let aplicou = false;
    act(() => {
      aplicou = result.current.aplicarJa();
    });
    expect(aplicou).toBe(false);
    act(() => result.current.escolher(2));
    act(() => {
      aplicou = result.current.aplicarJa();
    });
    expect(aplicou).toBe(true);
    expect(result.current.aplicada).toBe(2);
  });
});

describe('MemoriaPosicao', () => {
  it('guarda linha e cartão por aba e a coluna de cada linha', () => {
    const m = new MemoriaPosicao();
    expect(m.posicao('todas')).toBeUndefined();
    expect(m.coluna('todas-0')).toBe(0);
    m.guardar('todas', 0, 'todas-0', 4, 'x');
    m.guardar('todas', 2, 'todas-2', 1, 'y');
    expect(m.posicao('todas')).toEqual({linha: 2, cartao: 'y'});
    expect(m.coluna('todas-0')).toBe(4);
  });
});
