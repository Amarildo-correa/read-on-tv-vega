import {
  acharMaterias,
  pedidoDaFala,
  pedidoDoLancador,
  responder,
} from '../src/domain/pedido';
import type {Materia} from '../src/domain/tipos';

const materia = (id: string, titulo: string, editoria = 'geral'): Materia => ({
  id,
  titulo,
  editoria,
  imagem: '',
  data: 0,
});
const TODAS = [
  materia('1', 'Vacinação contra a dengue começa em São Paulo', 'saude'),
  materia('2', 'Casos de dengue caem no país', 'saude'),
  materia('3', 'Inflação recua e dólar fecha em baixa', 'economia'),
];
const ids = (texto: string) => acharMaterias(TODAS, texto).map((m) => m.id);

describe('pedidoDoLancador', () => {
  it('lê o id do catálogo e o texto da busca', () => {
    expect(
      pedidoDoLancador(
        [
          {tipo: 6, valor: 'Saúde', ids: []},
          {tipo: 13, valor: 'dengue', ids: [{nome: 'amzn_id', valor: '12'}]},
        ],
        true,
      ),
    ).toEqual({acao: 'abrir', texto: 'dengue', id: '12'});
  });
  it('aceita o deep link e ignora id de outro catálogo', () => {
    const com = (nome: string, valor: string) =>
      pedidoDoLancador([{tipo: 13, valor: '', ids: [{nome, valor}]}], true);
    expect(com('launch_url', 'readontv://materia?id=7')?.id).toBe('7');
    expect(com('ENTITY_ID', '7')).toBeUndefined();
  });
  it('sem autoPlay, procura; sem nada, não há pedido', () => {
    expect(
      pedidoDoLancador([{tipo: 6, valor: 'Economia', ids: []}], false),
    ).toEqual({acao: 'procurar', texto: 'Economia', id: undefined});
    expect(pedidoDoLancador([], true)).toBeUndefined();
  });
});

describe('pedidoDaFala', () => {
  it.each([
    ['Alexa, procure notícias sobre dengue.', 'procurar', 'dengue'],
    ['Busque matérias de economia no Read on TV', 'procurar', 'economia'],
    ['abra a notícia da vacinação', 'abrir', 'vacinação'],
    ['Leia a reportagem sobre o dólar', 'abrir', 'o dólar'],
  ])('%s', (fala, acao, texto) => {
    expect(pedidoDaFala(fala)).toEqual({acao, texto});
  });
  it('ignora o que não é sobre notícias', () => {
    for (const fala of ['', 'Abra a Netflix', 'aumente o volume', 'procure filmes']) {
      expect(pedidoDaFala(fala)).toBeUndefined();
    }
  });
});

describe('acharMaterias', () => {
  it('ignora acento, maiúsculas, plural e palavras vazias', () => {
    expect(ids('VACINACAO')).toEqual(['1']);
    expect(ids('notícias sobre a Dengue')).toEqual(['1', '2']);
    expect(ids('caso')).toEqual(['2']);
  });
  it('fica com as que têm mais palavras, e acha pela editoria', () => {
    expect(ids('dengue em são paulo')).toEqual(['1']);
    expect(ids('economia')).toEqual(['3']);
  });
  it('não acha com menos da metade das palavras, nem sem palavras', () => {
    expect(ids('dengue futebol basquete')).toEqual([]);
    expect(ids('notícias')).toEqual([]);
  });
});

describe('responder', () => {
  it('o id vale mais que o texto', () => {
    expect(
      responder(TODAS, {acao: 'procurar', texto: 'dengue', id: '3'}),
    ).toEqual({tipo: 'materia', id: '3'});
  });
  it('abrir vai direto se só uma serve; senão, lista', () => {
    expect(responder(TODAS, {acao: 'abrir', texto: 'dólar'})).toEqual({
      tipo: 'materia',
      id: '3',
    });
    expect(responder(TODAS, {acao: 'abrir', texto: 'dengue'}).tipo).toBe('lista');
    expect(responder(TODAS, {acao: 'procurar', texto: 'dólar'}).tipo).toBe('lista');
  });
  it('id fora da lista e sem texto: nada', () => {
    expect(responder(TODAS, {acao: 'abrir', texto: '', id: '99'})).toEqual({
      tipo: 'nada',
      texto: '',
    });
  });
});
