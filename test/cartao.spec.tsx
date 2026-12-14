import FastImage from '@amazon-devices/react-native-fast-image';
import React from 'react';
import {DeviceEventEmitter} from 'react-native';
import {FocoNativo} from '@amazon-devices/foco-nativo';
import {fireEvent, render} from '@testing-library/react-native';
import {Cartao, ContextoMenu} from '../src/components/Cartao';
import {EVENTO_FOCO} from '../src/app/foco';
import {duracao} from '../src/theme/tokens';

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

  it('registra uma vez no nativo, ouve o foco por evento e trava o desenho com o menu aberto', () => {
    let tag = 100;
    // No `react-native`, `findNodeHandle` é um getter do índice.
    const handle = jest
      .spyOn(require('react-native'), 'findNodeHandle', 'get')
      .mockReturnValue(() => tag++);
    const onFocar = jest.fn();
    const acoes = {abrir: jest.fn(), segurar: jest.fn()};
    const arvore = (aberto: boolean) => (
      <ContextoMenu.Provider value={aberto}>
        <Cartao item={item} indice={2} acoes={acoes} onFocar={onFocar} />
      </ContextoMenu.Provider>
    );
    const tela = render(arvore(false), {createNodeMock: () => ({})});
    expect(FocoNativo.ligar).toHaveBeenCalledWith(100, 101, 102);
    DeviceEventEmitter.emit(EVENTO_FOCO, 100);
    expect(onFocar).toHaveBeenCalledWith(item, 2);
    tela.rerender(arvore(true));
    expect(FocoNativo.forcar).toHaveBeenLastCalledWith(100, 1);
    tela.unmount();
    expect(FocoNativo.desligar).toHaveBeenCalledWith(100);
    handle.mockRestore();
  });
});
