import {textoDaMensagem} from '../src/domain/notificacao';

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
