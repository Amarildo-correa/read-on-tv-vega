import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {TelaBusca} from '../src/components/TelaBusca';
import {
  aplicar,
  CASAS_FAIXA,
  grade,
  TECLA_ENTRADA,
  VARIANTES,
} from '../src/domain/busca';
import {NAV} from '../src/domain/catalogo';

describe('Busca: domínio', () => {
  it('edita o texto', () => {
    let t = '';
    t = aplicar(t, {tipo: 'espaco'});
    expect(t).toBe('');
    t = aplicar(t, {tipo: 'char', valor: 'a'});
    t = aplicar(t, {tipo: 'espaco'});
    t = aplicar(t, {tipo: 'espaco'});
    t = aplicar(t, {tipo: 'char', valor: 'b'});
    expect(t).toBe('a b');
    expect(aplicar(t, {tipo: 'apagar'})).toBe('a ');
    expect(aplicar(t, {tipo: 'limpar'})).toBe('');
  });

  it('tem ids únicos e a entrada existe nos dois modos', () => {
    for (const modo of ['letras', 'numeros'] as const) {
      const ids = grade(modo)
        .flat()
        .filter(Boolean)
        .map((t) => t!.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(TECLA_ENTRADA);
    }
  });

  it('números como no YouTube', () => {
    const linhas = grade('numeros')
      .slice(0, 4)
      .map((l) =>
        l
          .slice(0, 7)
          .map((t) => t?.rotulo)
          .join(''),
      );
    expect(linhas[0]).toBe('123&#()');
    expect(linhas[1]).toBe('456@!?:');
    expect(linhas[2]).toBe('789.-_"');
    expect(linhas[3]).toBe('0/$%+[]');
  });

  it('variantes acentuadas: só vogais e C, e cabem na faixa', () => {
    expect(Object.keys(VARIANTES).sort()).toEqual([
      'a',
      'c',
      'e',
      'i',
      'o',
      'u',
    ]);
    expect(VARIANTES.a).toEqual(['á', 'ã', 'à', 'â', 'ª']);
    expect(VARIANTES.o).toEqual(['ó', 'º', 'ô', 'õ', 'ö']);
    expect(VARIANTES.u).toEqual(['ú', 'ü']);
    expect(VARIANTES.c).toEqual(['ç']);
    for (const v of Object.values(VARIANTES)) {
      expect(v.length).toBeLessThanOrEqual(CASAS_FAIXA);
    }
  });

  it('a Busca do catálogo usa o teclado', () => {
    expect(NAV.find((n) => n.id === 'busca')?.tela?.teclado).toBe(true);
  });
});

describe('Busca: tela', () => {
  const montar = () =>
    render(<TelaBusca onAviso={jest.fn()} />, {createNodeMock: () => ({})});

  it('digita ao OK e descreve o texto para o leitor de tela', () => {
    const tela = montar();
    expect(tela.getByTestId('busca-texto').props['aria-label']).toBe(
      'Nada digitado',
    );
    fireEvent.press(tela.getByTestId('tecla-0-0'));
    fireEvent.press(tela.getByTestId('tecla-0-1'));
    expect(tela.getByTestId('busca-texto').props['aria-label']).toBe(
      'Texto digitado: ab',
    );
    fireEvent.press(tela.getByTestId('tecla-0-7'));
    expect(tela.getByTestId('busca-texto').props['aria-label']).toBe(
      'Texto digitado: a',
    );
  });

  it('troca para números mantendo a tecla do modo no lugar', () => {
    const tela = montar();
    expect(tela.getByLabelText('Teclado de números')).toBeTruthy();
    fireEvent.press(tela.getByTestId('tecla-1-7'));
    fireEvent.press(tela.getByTestId('tecla-0-0'));
    expect(tela.getByTestId('busca-texto').props['aria-label']).toBe(
      'Texto digitado: 1',
    );
    expect(tela.getByLabelText('Teclado de letras')).toBeTruthy();
  });
});
