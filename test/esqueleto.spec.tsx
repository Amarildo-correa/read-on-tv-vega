import React from 'react';
import {Text} from 'react-native';
import {act, render, renderHook} from '@testing-library/react-native';
import {useEscolhaAdiada} from '../src/app/escolha';
import {ControleFoco} from '../src/app/foco';
import {Cobertura} from '../src/components/Cobertura';

const PAUSA = 240;

describe('troca de conteúdo com esqueleto', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const avancar = (ms: number) => act(() => jest.advanceTimersByTime(ms));

  it('o conteúdo antigo deixa de estar pronto na hora, e o novo só vem quando o foco assenta', () => {
    const {result} = renderHook(() => useEscolhaAdiada<number>(0, PAUSA));
    expect(result.current.pronta).toBe(true);
    act(() => result.current.escolher(1));
    expect(result.current).toMatchObject({
      vista: 1,
      aplicada: 0,
      pronta: false,
    });
    avancar(PAUSA - 1);
    act(() => result.current.escolher(2));
    avancar(PAUSA - 1);
    expect(result.current.pronta).toBe(false);
    avancar(1);
    expect(result.current).toMatchObject({vista: 2, aplicada: 2, pronta: true});
  });

  it('focar de novo a escolha atual não desmonta nada; passar por ela no caminho também espera', () => {
    const {result} = renderHook(() => useEscolhaAdiada<number>(0, PAUSA));
    act(() => result.current.escolher(0));
    expect(result.current.pronta).toBe(true);
    act(() => result.current.escolher(1));
    act(() => result.current.escolher(0));
    expect(result.current.pronta).toBe(false);
    avancar(PAUSA);
    expect(result.current).toMatchObject({aplicada: 0, pronta: true});
  });

  it('o esqueleto cobre até o conteúdo novo ser desenhado, e volta a cada troca', () => {
    const desenhar = (chave: string, pronto: boolean) => (
      <Cobertura chave={chave} pronto={pronto}>
        <Text>esqueleto</Text>
      </Cobertura>
    );
    const tela = render(desenhar('a', false));
    const coberta = () =>
      tela.queryByText('esqueleto', {includeHiddenElements: true}) !== null;
    expect(coberta()).toBe(false);
    avancar(449);
    expect(coberta()).toBe(false);
    avancar(1);
    expect(coberta()).toBe(true);
    tela.rerender(desenhar('a', true));
    expect(coberta()).toBe(true);
    avancar(100);
    expect(coberta()).toBe(false);
    tela.rerender(desenhar('b', true));
    avancar(100);
    expect(coberta()).toBe(false);
  });

  it('troca rápida cobre só com o fundo, sem esqueleto', () => {
    const desenhar = (chave: string, pronto: boolean) => (
      <Cobertura chave={chave} pronto={pronto}>
        <Text>esqueleto</Text>
      </Cobertura>
    );
    const tela = render(desenhar('a', false));
    avancar(200);
    tela.rerender(desenhar('a', true));
    avancar(100);
    expect(
      tela.queryByTestId('esqueleto', {includeHiddenElements: true}),
    ).toBeNull();
    expect(
      tela.queryByText('esqueleto', {includeHiddenElements: true}),
    ).toBeNull();
  });

  it('tecla segurada: a espera conta do começo e o esqueleto fica quando a escolha assenta', () => {
    const desenhar = (chave: string) => (
      <Cobertura chave={chave} pronto={false}>
        <Text>esqueleto</Text>
      </Cobertura>
    );
    const tela = render(desenhar('a'));
    const coberta = () =>
      tela.queryByText('esqueleto', {includeHiddenElements: true}) !== null;
    avancar(400);
    expect(coberta()).toBe(false);
    tela.rerender(desenhar('b'));
    avancar(50);
    expect(coberta()).toBe(true);
    tela.rerender(desenhar('c'));
    expect(coberta()).toBe(true);
  });

  it('avisa quando o nó de um alvo entra e quando sai', () => {
    const controle = new ControleFoco({handle: () => 1, focar: jest.fn()});
    const presente: boolean[] = [];
    const parar = controle.ouvirNos((id) =>
      presente.push(controle.no(id) !== undefined),
    );
    const no = {} as Parameters<ControleFoco['registrar']>[1];
    controle.registrar('a', no);
    controle.esquecer('a', no);
    parar();
    controle.registrar('a', no);
    expect(presente).toEqual([true, false]);
  });
});
