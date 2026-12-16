import {
  destinoDe,
  focoDaTecla,
  ID_ATUALIZAR,
  type Saidas,
} from '../src/app/buscaFoco';
import {celulas, vizinho, vizinhoLateral} from '../src/domain/busca';

/** Ids: `linha-coluna`; a última linha tem ESPAÇO 4-0, LIMPAR 4-1 e PESQUISAR 4-2. */
const SAIDAS: Saidas = {
  cima: 'topo',
  baixo: 'embaixo',
  esquerda: 'nav',
  direita: 'lado',
};
const foco = (id: string) => ({foco: focoDaTecla(id)});

describe('Busca: geometria', () => {
  it('vizinhos retos e bordas', () => {
    expect(vizinho('letras', '0-0', 'direita')).toBe('0-1');
    expect(vizinho('letras', '0-0', 'esquerda')).toBeNull();
    expect(vizinho('letras', '0-0', 'cima')).toBeNull();
    expect(vizinho('letras', '0-0', 'baixo')).toBe('1-0');
    // U (2-6) não tem tecla à direita nem abaixo do ⌫/&123.
    expect(vizinho('letras', '2-6', 'direita')).toBeNull();
    expect(vizinho('letras', '1-7', 'baixo')).toBeNull();
  });

  it('as pílulas da última linha ficam sob as teclas certas', () => {
    expect(vizinho('letras', '3-0', 'baixo')).toBe('4-0');
    expect(vizinho('letras', '3-3', 'baixo')).toBe('4-1');
    expect(vizinho('letras', '3-5', 'baixo')).toBe('4-2');
    expect(vizinho('letras', '4-2', 'cima')).toBe('3-5');
    expect(vizinho('letras', '4-2', 'baixo')).toBeNull();
    expect(vizinho('letras', '4-2', 'direita')).toBeNull();
  });

  it('do fim de uma linha sem tecla, o lado salta para a linha vizinha', () => {
    expect(vizinhoLateral('letras', '2-6', 'direita')).toBe('1-7');
    expect(vizinhoLateral('letras', '3-6', 'direita')).toBeNull();
    expect(vizinhoLateral('letras', '0-0', 'esquerda')).toBeNull();
  });

  it('as células têm id único nos dois modos', () => {
    for (const modo of ['letras', 'numeros'] as const) {
      const ids = celulas(modo).map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe('Busca: destino do direcional', () => {
  const d = (
    atual: string,
    dir: Parameters<typeof destinoDe>[3],
    faixa = null,
  ) => destinoDe('letras', atual, faixa, dir, SAIDAS);

  it('no meio da grade é do Vega', () => {
    expect(d('1-2', 'direita')).toBeNull();
    expect(d('1-2', 'baixo')).toBeNull();
    expect(d('1-2', 'cima')).toBeNull();
  });

  it('as bordas do teclado vão às saídas', () => {
    expect(d('4-0', 'baixo')).toEqual({foco: 'embaixo'});
    expect(d('4-2', 'baixo')).toEqual({foco: 'embaixo'});
    expect(d('3-6', 'direita')).toEqual({foco: 'lado'});
    expect(d('4-2', 'direita')).toEqual({foco: 'lado'});
    expect(d('1-0', 'esquerda')).toEqual({foco: 'nav'});
    expect(d('1-3', 'cima')).toBeNull(); // D... tem tecla acima: é do Vega
    expect(d('0-3', 'cima')).toEqual({foco: 'topo'}); // D não tem variantes
  });

  it('do U, o → vai ao &123', () => {
    expect(d('2-6', 'direita')).toEqual(foco('1-7'));
  });

  it('em A, E, e C o ↑ abre a faixa', () => {
    expect(d('0-0', 'cima')).toEqual({abrirFaixa: {id: '0-0', letra: 'a'}});
    expect(d('0-4', 'cima')).toEqual({abrirFaixa: {id: '0-4', letra: 'e'}});
    expect(d('0-2', 'cima')).toEqual({abrirFaixa: {id: '0-2', letra: 'c'}});
  });

  it('no modo de números não há faixa', () => {
    expect(destinoDe('numeros', '0-0', null, 'cima', SAIDAS)).toEqual({
      foco: 'topo',
    });
  });

  describe('faixa aberta', () => {
    const a = {id: '0-0', letra: 'a'};
    const o = {id: '2-0', letra: 'o'};
    const u = {id: '2-6', letra: 'u'};
    const e = {id: '0-4', letra: 'e'};

    it('A e E: o ↑ da faixa chega ao item de cima', () => {
      expect(d('v0', 'cima', a as never)).toEqual({foco: 'topo'});
      expect(d('v1', 'cima', e as never)).toEqual({foco: 'topo'});
    });

    it('o ↑ nas outras vai à tecla acima da letra de origem', () => {
      expect(d('v2', 'cima', o as never)).toEqual(foco('1-0'));
      expect(d('v0', 'cima', u as never)).toEqual(foco('1-6'));
    });

    it('↓ volta à letra', () => {
      expect(d('v3', 'baixo', o as never)).toEqual(foco('2-0'));
    });

    it('dentro da faixa ←/→ são do Vega, nas pontas saem pela letra de origem', () => {
      expect(d('v1', 'esquerda', o as never)).toBeNull();
      expect(d('v1', 'direita', o as never)).toBeNull();
      expect(d('v0', 'esquerda', o as never)).toEqual({foco: 'nav'});
      expect(d('v4', 'direita', o as never)).toEqual(foco('2-1'));
      expect(d('v0', 'esquerda', u as never)).toEqual(foco('2-5'));
      expect(d('v1', 'direita', u as never)).toEqual(foco('1-7'));
    });

    it('sem a faixa aberta, uma casa não faz nada', () => {
      expect(d('v0', 'cima')).toBeNull();
    });
  });
});

describe('Busca: o botão Atualizar, na 1ª linha do grupo', () => {
  it('↓ entra nas teclas; ← e → são as saídas; ↑ não vai a lugar nenhum', () => {
    const d = (dir: 'cima' | 'baixo' | 'esquerda' | 'direita') =>
      destinoDe('letras', ID_ATUALIZAR, null, dir, SAIDAS);
    expect(d('baixo')).toEqual(foco('0-0'));
    expect(d('esquerda')).toEqual({foco: 'nav'});
    expect(d('direita')).toEqual({foco: 'lado'});
    expect(d('cima')).toBeNull();
    expect(
      destinoDe('letras', ID_ATUALIZAR, null, 'direita', {esquerda: 'nav'}),
    ).toBeNull();
  });
});
