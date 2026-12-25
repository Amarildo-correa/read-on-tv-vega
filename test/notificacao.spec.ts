import {
  imagemDaMensagem,
  materiaDaMensagem,
  tempoDaMensagem,
  textoDaMensagem,
} from '../src/domain/notificacao';
import {
  buscaDoLink,
  idDoLink,
  linkDaBusca,
  linkDaMateria,
} from '../src/domain/link';

describe('textoDaMensagem', () => {
  it('junta título e corpo da notificação', () => {
    expect(textoDaMensagem({notification: {title: 'Olá', body: 'mundo'}})).toBe('Olá: mundo');
  });
  it('sem notificação, usa os dados', () => {
    expect(textoDaMensagem({notification: null, data: {title: 'Só título'}})).toBe('Só título');
  });
  it('fica vazio quando não há texto', () => {
    expect(textoDaMensagem({data: {chave: 'valor'}})).toBe('');
  });
});

describe('tempoDaMensagem', () => {
  it('lê os segundos do campo `time`, junto da notificação', () => {
    expect(tempoDaMensagem({notification: {title: 'Olá'}, data: {time: '40'}})).toBe(40);
  });
  it('sem número positivo, não pede tempo', () => {
    for (const data of [{}, {time: ''}, {time: 'abc'}, {time: '-5'}, {time: '0'}] as Record<string, string>[]) {
      expect(tempoDaMensagem({data})).toBeUndefined();
    }
  });
});

describe('imagemDaMensagem', () => {
  const url = 'https://exemplo.com/foto.jpg';
  it('lê o campo `image` da notificação ou dos dados', () => {
    expect(imagemDaMensagem({notification: {image: url}})).toBe(url);
    expect(imagemDaMensagem({data: {image: url}})).toBe(url);
  });
  it('ignora o que não é HTTPS', () => {
    expect(imagemDaMensagem({})).toBeUndefined();
    expect(imagemDaMensagem({data: {image: 'foto.jpg'}})).toBeUndefined();
  });
});

describe('link da matéria', () => {
  it('lê o `id` de `data.materia` e ignora o que não é número', () => {
    expect(materiaDaMensagem({data: {materia: '123'}})).toBe('123');
    expect(materiaDaMensagem({data: {materia: 'abc'}})).toBeUndefined();
    expect(materiaDaMensagem({})).toBeUndefined();
  });
  it('monta e lê o link', () => {
    expect(idDoLink(linkDaMateria('123'))).toBe('123');
    for (const url of [null, '', 'pkg://com.readontv.vega.main', 'readontv://materia?id=a']) {
      expect(idDoLink(url)).toBeUndefined();
    }
  });
});

describe('deep link da Busca', () => {
  it('lê o texto de search?q=', () => {
    expect(buscaDoLink(linkDaBusca('São Paulo'))).toBe('São Paulo');
    expect(buscaDoLink('readontv://search?q=meio+ambiente')).toBe(
      'meio ambiente',
    );
    for (const url of [
      null,
      'readontv://search?q=',
      'readontv://search?q=%',
      'readontv://materia?id=1',
    ]) {
      expect(buscaDoLink(url)).toBeUndefined();
    }
  });
});
