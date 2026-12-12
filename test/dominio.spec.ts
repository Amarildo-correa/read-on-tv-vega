import {tempoRelativo} from '../src/domain/tempo';
import {juntarFeeds, montarLinhas, materiasPorAba, paraCartao} from '../src/domain/materias';
import {ABAS, ABA_INICIAL} from '../src/domain/catalogo';
import {idDoGuid, lerXml, limparTitulo} from '../src/services/rss';
import type {Materia} from '../src/domain/tipos';
import {MemoriaPosicao} from '../src/domain/memoria';

const AGORA = Date.parse('2026-12-10T12:00:00Z');
const minutosAtras = (n: number) => AGORA - n * 60000;

describe('tempoRelativo', () => {
  it('cobre as faixas', () => {
    expect(tempoRelativo(AGORA, AGORA)).toBe('agora');
    expect(tempoRelativo(minutosAtras(5), AGORA)).toBe('há 5 min');
    expect(tempoRelativo(minutosAtras(180), AGORA)).toBe('há 3 h');
    expect(tempoRelativo(minutosAtras(60 * 30), AGORA)).toBe('ontem');
    expect(tempoRelativo(minutosAtras(60 * 24 * 5), AGORA)).toMatch(/^\d\d\/\d\d$/);
  });
  it('data inválida ou futura vira vazio', () => {
    expect(tempoRelativo(NaN, AGORA)).toBe('');
    expect(tempoRelativo(AGORA + 600000, AGORA)).toBe('');
  });
});

const mat = (id: string, editoria: string, data: number, titulo = 't' + id): Materia => ({
  id,
  titulo,
  editoria,
  data,
  imagem: '',
});

describe('materias', () => {
  it('junta feeds: remove duplicado (1ª editoria vence), sem título/id, ordena por data', () => {
    const r = juntarFeeds([
      [mat('1', 'politica', 10), mat('', 'politica', 99), mat('2', 'politica', 30, '')],
      [mat('1', 'geral', 10), mat('3', 'geral', 20), mat('4', 'geral', NaN)],
    ]);
    expect(r.map(m => m.id)).toEqual(['3', '1', '4']);
    expect(r.find(m => m.id === '1')?.editoria).toBe('politica');
  });

  it('monta linhas de 10 e absorve sobra com menos de 3', () => {
    const itens = Array.from({length: 22}, (_, i) => ({id: String(i)}));
    expect(montarLinhas(itens, 'x').map(l => l.itens.length)).toEqual([10, 12]);
    const itens2 = Array.from({length: 25}, (_, i) => ({id: String(i)}));
    expect(montarLinhas(itens2, 'x').map(l => l.itens.length)).toEqual([10, 10, 5]);
  });

  it('separa por aba; itens de ultimasnoticias só em Últimas', () => {
    const por = materiasPorAba([mat('1', 'politica', 2), mat('2', 'ultimasnoticias', 1)]);
    expect(por.todas).toHaveLength(2);
    expect(por.politica).toHaveLength(1);
  });

  it('cartão: editoria só em Últimas, com separador', () => {
    const m = mat('1', 'saude', minutosAtras(5));
    expect(paraCartao(m, true, AGORA).apoio).toBe(' | há 5 min');
    expect(paraCartao(m, true, AGORA).editoria).toBe('SAÚDE');
    expect(paraCartao(m, false, AGORA)).toMatchObject({editoria: '', apoio: 'há 5 min'});
  });

  it('"Últimas" é a aba inicial, a 2ª, e Política fecha a lista', () => {
    expect(ABAS[ABA_INICIAL].rotulo).toBe('Últimas');
    expect(ABA_INICIAL).toBe(1);
    expect(ABAS[ABAS.length - 1].rotulo).toBe('Política');
  });
});

describe('rss', () => {
  const xml = `<?xml version="1.0"?><rss><channel>
    <item>
      <title><![CDATA[Governo [anuncia]   plano]]></title>
      <guid isPermaLink="false">1711481 at https://agenciabrasil.ebc.com.br</guid>
      <pubDate>Wed, 10 Dec 2026 09:00:00 -0300</pubDate>
      <imagem-destaque>https://exemplo/foto.jpg</imagem-destaque>
    </item>
    <item>
      <title>Saúde &amp; bem-estar</title>
      <guid>9 at x</guid>
    </item></channel></rss>`;

  it('lê os campos usados', () => {
    const r = lerXml(xml, 'politica');
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({
      titulo: 'Governo (anuncia) plano',
      id: '1711481',
      imagem: 'https://exemplo/foto.jpg',
      editoria: 'politica',
    });
    expect(r[0].data).toBe(Date.parse('2026-12-10T12:00:00Z'));
    expect(r[1].titulo).toBe('Saúde & bem-estar');
    expect(Number.isNaN(r[1].data)).toBe(true);
    expect(r[1].imagem).toBe('');
  });

  it('id do guid e limpeza do título', () => {
    expect(idDoGuid('abc')).toBe('');
    expect(limparTitulo('a [b]  c')).toBe('a (b) c');
  });
});

describe('MemoriaPosicao', () => {
  it('volta uma aba ao começo sem mexer nas outras', () => {
    const memoria = new MemoriaPosicao();
    memoria.guardar('saude', 2, 'saude-2', 3, 'a');
    memoria.guardar('geral', 1, 'geral-1', 4, 'b');
    expect(memoria.esquecer('saude')).toBe(true);
    expect(memoria.posicao('saude')).toBeUndefined();
    expect(memoria.coluna('saude-2')).toBe(0);
    expect(memoria.coluna('geral-1')).toBe(4);
    expect(memoria.esquecer('saude')).toBe(false);
  });
});
