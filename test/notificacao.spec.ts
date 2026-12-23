import {
  imagemDaMensagem,
  tempoDaMensagem,
  textoDaMensagem,
} from '../src/domain/notificacao';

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
