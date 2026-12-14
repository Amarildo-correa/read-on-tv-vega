import React from 'react';
import {DeviceEventEmitter} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import {BotaoFoco} from '../src/components/BotaoFoco';
import {TelaAjustes} from '../src/components/TelaAjustes';
import {EVENTO_FOCO} from '../src/app/foco';
import {MemoriaAjustes, valorDe} from '../src/domain/ajustes';
import {AJUSTES, FEEDS, SITE, VERSAO} from '../src/domain/catalogo';
import {
  codigoDiagnostico,
  descreverCarga,
  preencher,
} from '../src/domain/diagnostico';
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

  it('mostra o texto de um item só de leitura, sem opções', () => {
    const memoria = new MemoriaAjustes();
    memoria.ultimo = AJUSTES.findIndex((a) => a.id === 'sobre');
    const {tela} = montar(memoria);
    expect(tela.getByText(VERSAO)).toBeTruthy();
    expect(tela.queryAllByRole('radio')).toHaveLength(0);
  });

  it('Relatar mostra o código de diagnóstico e o leva no QR', () => {
    const memoria = new MemoriaAjustes();
    memoria.ultimo = AJUSTES.findIndex((a) => a.id === 'relatar');
    const {tela} = montar(memoria);
    // Nenhuma carga terminou neste teste.
    const codigo = codigoDiagnostico(VERSAO, null);
    expect(tela.getByText(codigo)).toBeTruthy();
    expect(tela.getByTestId('qr').props.value).toBe(
      `${SITE}relatar/?c=${codigo}`,
    );
  });

  it('o título da direita não repete o nome na lista', () => {
    for (const a of AJUSTES) {
      expect(a.titulo).not.toBe(a.rotulo);
    }
  });

  it('Ajuda não ensina o controle', () => {
    const ajuda = AJUSTES.find((a) => a.id === 'ajuda')!;
    const textos = JSON.stringify(ajuda).toLowerCase();
    for (const tecla of ['direcional', 'controle', 'segurar', '☰']) {
      expect(textos).not.toContain(tecla);
    }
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

describe('Código de diagnóstico', () => {
  const nenhuma = FEEDS.map(() => false);

  it('leva a versão em base 36 e os feeds que falharam em hexadecimal', () => {
    expect(codigoDiagnostico('0.1.0', null)).toBe('010----');
    expect(codigoDiagnostico('0.1.0', nenhuma)).toBe('010-000');
    const duas = nenhuma.map((_, i) => i === 0 || i === 11);
    expect(codigoDiagnostico('1.12.35', duas)).toBe('1CZ-801');
    expect(codigoDiagnostico('0.1.0', FEEDS.map(() => true))).toBe('010-FFF');
  });

  it('descreve a carga', () => {
    expect(descreverCarga(null)).toMatch(/ainda não/);
    expect(descreverCarga(nenhuma)).toMatch(/Todas/);
    expect(descreverCarga(nenhuma.map((_, i) => i < 3))).toBe(
      `3 de ${FEEDS.length} editorias não carregaram.`,
    );
  });

  it('preenche os campos conhecidos e deixa os outros', () => {
    expect(preencher('{codigo} e {outro}', {codigo: 'X'})).toBe('X e {outro}');
  });

  it('o site decifra com os mesmos feeds, na mesma ordem', () => {
    const script = require('fs').readFileSync('web/relatar/script.js', 'utf8');
    const lista = /const FEEDS = (\[[^\]]*\]);/.exec(script)![1];
    expect(JSON.parse(lista.replace(/'/g, '"'))).toEqual(FEEDS);
  });
});
