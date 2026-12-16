import React from 'react';
import {act, render} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {TelaBusca} from '../src/components/TelaBusca';
import {
  acrescentar,
  lerHistorico,
  LIMITE_HISTORICO,
  type ItemHistorico,
} from '../src/domain/historico';
import {
  CHAVE_HISTORICO,
  guardarNoHistorico,
  historicoVoz,
} from '../src/services/historicoVoz';

describe('histórico de voz', () => {
  it('o mais novo vem primeiro, sem vazios e com limite', () => {
    let lista: ItemHistorico[] = acrescentar([], '1', ' tá  me ouvindo ');
    expect(lista).toEqual([{id: '1', texto: 'tá me ouvindo'}]);
    expect(acrescentar(lista, '2', '  ')).toBe(lista);
    for (let i = 2; i < 40; i++) {
      lista = acrescentar(lista, `${i}`, `texto ${i}`);
    }
    expect(lista).toHaveLength(LIMITE_HISTORICO);
    expect(lista[0].id).toBe('39');
  });

  it('lê o salvo e ignora o que estiver estragado', () => {
    expect(lerHistorico(null)).toEqual([]);
    expect(lerHistorico('{')).toEqual([]);
    expect(lerHistorico('[{"id":"1","texto":"a"},null,{"id":2}]')).toEqual([
      {id: '1', texto: 'a'},
    ]);
  });

  it('aparece na Busca, focável, e fica salvo', async () => {
    const tela = render(<TelaBusca onAviso={jest.fn()} />, {
      createNodeMock: () => ({}),
    });
    expect(tela.queryByLabelText('Histórico de pesquisa')).toBeNull();
    await act(() => guardarNoHistorico('notícias de economia'));
    const item = tela.getByLabelText('notícias de economia');
    expect(item.props.focusable).toBe(true);
    expect(lerHistorico(await AsyncStorage.getItem(CHAVE_HISTORICO))).toEqual(
      historicoVoz.ler(),
    );
  });
});
