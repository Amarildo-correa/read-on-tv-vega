import React from 'react';
import {DeviceEventEmitter} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import {BotaoFoco} from '../src/components/BotaoFoco';
import {TelaAjustes} from '../src/components/TelaAjustes';
import {EVENTO_FOCO} from '../src/app/foco';
import {
  MemoriaAjustes,
  escolhaDe,
  marcadasDe,
  valorDe,
} from '../src/domain/ajustes';
import {AJUSTES, VERSAO} from '../src/domain/catalogo';
import {
  CHAVE_AJUSTES,
  gravarEscolhas,
  lerEscolhas,
} from '../src/services/preferencias';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

  it('o ajuste escolhido fica ativado, e sair da tela volta ao primeiro', () => {
    const memoria = new MemoriaAjustes();
    memoria.ultimo = 2;
    const ativados = (tela: ReturnType<typeof montar>['tela']) =>
      tela
        .UNSAFE_getAllByType(BotaoFoco)
        .slice(0, AJUSTES.length)
        .map((b) => b.props.ativo);

    const antes = montar(memoria).tela;
    expect(ativados(antes)).toEqual(AJUSTES.map((_, i) => i === 2));
    antes.unmount();
    expect(ativados(montar(memoria).tela)).toEqual(
      AJUSTES.map((_, i) => i === 0),
    );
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

  it('grava a escolha no aparelho e a lê na abertura seguinte', async () => {
    await AsyncStorage.clear();
    const {tela} = montar();
    fireEvent.press(tela.getByTestId('opcao-desligado'));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(duracao.confirmar);
    });

    const memoria = new MemoriaAjustes();
    memoria.carregar(lerEscolhas());
    await memoria.pronta;
    expect(memoria.escolhas).toEqual({som: 'desligado'});
  });

  it('na escolha múltipla o OK desmarca e marca, e a última fica', () => {
    const conteudo = AJUSTES.find((a) => a.id === 'conteudo')!;
    const ids = conteudo.opcoes.map((o) => o.id);
    let escolhas: Record<string, string> = {};
    const ok = (id: string) => {
      escolhas = {conteudo: escolhaDe(conteudo, escolhas, id)};
    };
    expect(marcadasDe(conteudo, escolhas)).toEqual(ids);
    ids.forEach(ok);
    expect(marcadasDe(conteudo, escolhas)).toEqual(ids.slice(-1));
    ok(ids[0]);
    expect(marcadasDe(conteudo, escolhas)).toEqual([ids[0], ids[ids.length - 1]]);
  });

  it('mostra o texto de um item só de leitura, sem opções', () => {
    const memoria = new MemoriaAjustes();
    memoria.ultimo = AJUSTES.findIndex((a) => a.id === 'sobre');
    const {tela} = montar(memoria);
    expect(tela.getByText(VERSAO)).toBeTruthy();
    expect(tela.queryAllByRole('radio')).toHaveLength(0);
  });

  it('a versão exibida é a do manifest', () => {
    const manifest = require('fs').readFileSync('manifest.toml', 'utf8');
    expect(manifest).toContain(`version = "${VERSAO}"`);
  });

  it('usa o padrão quando o salvo não serve', async () => {
    await AsyncStorage.setItem(CHAVE_AJUSTES, 'isto não é JSON');
    expect(await lerEscolhas()).toEqual({});
    await gravarEscolhas({tema: 'sepia'});
    const memoria = new MemoriaAjustes();
    memoria.escolhas = await lerEscolhas();
    expect(valorDe(tema, memoria.escolhas)).toBe('escuro');
  });
});
