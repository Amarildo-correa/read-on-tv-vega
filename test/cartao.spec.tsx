import FastImage from '@amazon-devices/react-native-fast-image';
import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {Cartao, ContextoMenu} from '../src/components/Cartao';
import {cor, duracao} from '../src/theme/tokens';

const item = {
  id: '1',
  titulo: 'Título',
  editoria: '',
  apoio: 'há 1 h',
  imagem: '',
};

function montar(menuAberto = false) {
  const acoes = {abrir: jest.fn(), segurar: jest.fn()};
  const arvore = (aberto: boolean) => (
    <ContextoMenu.Provider value={aberto}>
      <Cartao item={item} indice={0} acoes={acoes} onFocar={jest.fn()} />
    </ContextoMenu.Provider>
  );
  const tela = render(arvore(menuAberto));
  return {acoes, tela, abrirMenu: () => tela.rerender(arvore(true))};
}

describe('Cartao', () => {
  it('liga o OK curto e o segurado às ações', () => {
    jest.useFakeTimers();
    const {acoes, tela} = montar();
    const botao = tela.getByRole('button');
    fireEvent(botao, 'press');
    fireEvent(botao, 'longPress');
    expect(acoes.abrir).not.toHaveBeenCalled();
    jest.advanceTimersByTime(duracao.confirmar);
    expect(acoes.abrir).toHaveBeenCalledWith(item);
    expect(acoes.segurar).toHaveBeenCalledWith(item);
    jest.useRealTimers();
  });

  it('mostra a foto da matéria com o FastImage', () => {
    const uri = 'https://exemplo/foto.jpg';
    const tela = render(
      <Cartao
        item={{...item, imagem: uri}}
        indice={0}
        acoes={{abrir: jest.fn(), segurar: jest.fn()}}
        onFocar={jest.fn()}
      />,
    );
    const foto = tela.UNSAFE_getByType(FastImage);
    expect(foto.props.source).toEqual({uri, priority: 'normal'});
    expect(foto.props.resizeMode).toBe(FastImage.resizeMode.cover);
  });

  it('dá prioridade alta à foto da linha em que o foco vai cair', () => {
    const tela = render(
      <Cartao
        item={{...item, imagem: 'https://exemplo/foto.jpg'}}
        indice={0}
        acoes={{abrir: jest.fn(), segurar: jest.fn()}}
        onFocar={jest.fn()}
        prioritaria
      />,
    );
    expect(tela.UNSAFE_getByType(FastImage).props.source.priority).toBe('high');
  });

  it('perde o desenho de foco com o menu aberto', () => {
    const {tela, abrirMenu} = montar();
    fireEvent(tela.getByRole('button'), 'focus');
    expect(tela.getByText('Título')).toHaveStyle({color: cor.foco});
    abrirMenu();
    expect(tela.getByText('Título')).toHaveStyle({color: cor.repouso});
  });
});
