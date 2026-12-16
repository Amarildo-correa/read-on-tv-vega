/* global globalThis */
import React from 'react';
import {act, fireEvent, render} from '@testing-library/react-native';
import {TelaBusca} from '../src/components/TelaBusca';
import {lerHistorico, TEXTO_SEM_HISTORICO} from '../src/domain/historico';
import {buscarHistorico} from '../src/services/historicoVoz';

const servidor = (lista: unknown) =>
  jest
    .fn()
    .mockResolvedValue({ok: true, text: async () => JSON.stringify(lista)});

describe('histórico de voz', () => {
  const fetchOriginal = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = fetchOriginal;
  });

  it('lê o que veio do servidor e ignora o que estiver estragado', () => {
    expect(lerHistorico(null)).toEqual([]);
    expect(lerHistorico('{')).toEqual([]);
    expect(
      lerHistorico(
        '[{"id":"1","texto":"a"},null,{"id":2},{"id":"3","texto":"b","falha":true}]',
      ),
    ).toEqual([
      {id: '1', texto: 'a'},
      {id: '3', texto: 'b', falha: true},
    ]);
  });

  it('busca no servidor e devolve null se ele não responde', async () => {
    globalThis.fetch = servidor([{id: '7', texto: 'do servidor'}]);
    expect(await buscarHistorico()).toEqual([{id: '7', texto: 'do servidor'}]);
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('recusado'));
    expect(await buscarHistorico()).toBeNull();
    globalThis.fetch = jest.fn().mockResolvedValue({ok: false});
    expect(await buscarHistorico()).toBeNull();
  });

  it('a Busca começa sem histórico e só o Atualizar o mostra; servidor fora avisa e mantém', async () => {
    const onAviso = jest.fn();
    globalThis.fetch = servidor([
      {id: '2', texto: 'segunda'},
      {id: '1', texto: 'primeira'},
    ]);
    const tela = render(<TelaBusca onAviso={onAviso} />, {
      createNodeMock: () => ({}),
    });
    expect(tela.queryByLabelText('Histórico de pesquisa')).toBeNull();
    await act(async () => fireEvent.press(tela.getByTestId('busca-atualizar')));
    expect(tela.getByLabelText('2: segunda').props.focusable).toBe(true);
    expect(tela.getByLabelText('1: primeira').props.focusable).toBe(true);
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('fora'));
    await act(async () => fireEvent.press(tela.getByTestId('busca-atualizar')));
    expect(onAviso).toHaveBeenCalledWith(TEXTO_SEM_HISTORICO);
    expect(tela.getByLabelText('2: segunda')).toBeTruthy();
  });
});
