import {Image} from 'react-native';
import {criarAntecipador, esquecerAntecipadas} from '../src/app/antecipacao';
import {fotosAdiante} from '../src/domain/antecipacao';

const linhas = [0, 1, 2, 3].map((l) => ({
  id: `l${l}`,
  itens: [0, 1, 2, 3].map((c) => ({
    id: `${l}-${c}`,
    titulo: '',
    editoria: '',
    apoio: '',
    imagem: l === 2 && c === 1 ? '' : `${l}-${c}`,
  })),
}));

const janela = {primeiraLinha: 2, linhas: 2, primeiroCartao: 2, cartoes: 2};

describe('antecipação das fotos', () => {
  it('pega o que vem depois na linha e nas linhas não montadas', () => {
    const urls = fotosAdiante(
      linhas,
      0,
      0,
      (id) => (id === 'l3' ? 3 : 0),
      janela,
    );
    // Sem a foto vazia, e a linha 3 a partir da coluna em que vai abrir.
    expect(urls).toEqual(['0-2', '0-3', '2-0', '3-3']);
  });

  it('não passa do fim das listas', () => {
    expect(fotosAdiante(linhas, 3, 3, () => 0, janela)).toEqual([]);
  });

  it('pede cada foto uma vez', () => {
    const prefetch = jest
      .spyOn(Image, 'prefetch')
      .mockResolvedValue(true);
    const antecipar = criarAntecipador();
    antecipar(['a']);
    antecipar(['a', 'b']);
    antecipar(['b']);
    expect(prefetch.mock.calls).toEqual([['a'], ['b']]);
    esquecerAntecipadas();
    antecipar(['a']);
    expect(prefetch).toHaveBeenLastCalledWith('a');
  });
});
