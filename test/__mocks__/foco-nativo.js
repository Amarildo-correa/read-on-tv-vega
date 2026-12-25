module.exports = {
  FocoNativo: {
    ligar: jest.fn(),
    forcar: jest.fn(),
    desligar: jest.fn(),
    tocar: jest.fn(),
    silenciar: jest.fn(),
    paraSegundoPlano: jest.fn(() => false),
    limparCacheDeFotos: jest.fn(),
    registrarFonte: jest.fn(() => true),
    guardarFonte: jest.fn(() => true),
  },
};
