/**
 * Catálogo fixo do app: feeds, editorias, abas e destinos da coluna de navegação.
 */
import type {Aba, AcaoCartao, Ajuste, BotaoTela, Destino} from './tipos';

/**
 * Feeds da Agência Brasil em ordem de prioridade: uma matéria que aparece em vários fica
 * com a editoria do primeiro. As editorias específicas vêm antes de "geral" e
 * "ultimasnoticias".
 */
export const FEEDS: string[] = [
  'politica',
  'economia',
  'saude',
  'educacao',
  'justica',
  'direitos-humanos',
  'internacional',
  'esportes',
  'cultura',
  'meio-ambiente',
  'geral',
  'ultimasnoticias',
];

export const urlDoFeed = (feed: string): string =>
  `https://agenciabrasil.ebc.com.br/rss/${feed}/feed.xml`;

/** Rótulo de cada editoria, na ordem das abas (depois de "Últimas"). */
export const EDITORIAS: Record<string, string> = {
  politica: 'Política',
  economia: 'Economia',
  saude: 'Saúde',
  geral: 'Geral',
  educacao: 'Educação',
  esportes: 'Esportes',
  cultura: 'Cultura',
  internacional: 'Internacional',
  justica: 'Justiça',
  'direitos-humanos': 'Direitos Humanos',
  'meio-ambiente': 'Meio Ambiente',
};

/** Id da aba que mostra todas as matérias. */
export const ABA_TODAS = 'todas';

/** Economia fica antes de "Últimas"; Política fecha a lista. */
const ABAS_ANTES = ['economia'];
const ABAS_FIM = ['politica'];

const abasEditoria: Aba[] = Object.keys(EDITORIAS).map((id) => ({
  id,
  rotulo: EDITORIAS[id],
}));

export const ABAS: Aba[] = [
  ...abasEditoria.filter((a) => ABAS_ANTES.indexOf(a.id) !== -1),
  {id: ABA_TODAS, rotulo: 'Últimas'},
  ...abasEditoria.filter(
    (a) => ABAS_ANTES.indexOf(a.id) === -1 && ABAS_FIM.indexOf(a.id) === -1,
  ),
  ...abasEditoria.filter((a) => ABAS_FIM.indexOf(a.id) !== -1),
];

/** "Últimas" é a aba inicial (a 2ª), não a 1ª. */
export const ABA_INICIAL = ABAS.findIndex((a) => a.id === ABA_TODAS);

/** Matérias por linha (trilho). */
export const POR_LINHA = 10;

export const AVISO_EM_DESENVOLVIMENTO = 'Ação em desenvolvimento';

const botao = (
  id: string,
  rotulo: string,
  icone: BotaoTela['icone'],
): BotaoTela => ({id, rotulo, icone, aviso: AVISO_EM_DESENVOLVIMENTO});

/** A mesma do `manifest.toml` (há teste). */
export const VERSAO = '0.1.0';

/** Configurações, na ordem da tela. Item novo: uma entrada aqui. As escolhas ainda sem efeito. */
export const AJUSTES: Ajuste[] = [
  {
    id: 'som',
    rotulo: 'Som de navegação',
    titulo: 'Tocar sons ao usar o controle?',
    apoio:
      'Um estalo a cada movimento do foco e um clique ao pressionar OK ou o menu.',
    opcoes: [
      {id: 'ligado', rotulo: 'Ligado'},
      {id: 'desligado', rotulo: 'Desligado'},
    ],
  },
  {
    id: 'animacoes',
    rotulo: 'Animações',
    titulo: 'Animar as mudanças de tela?',
    apoio:
      'Deslizes das listas e transições entre as telas. Sem elas, o conteúdo troca na hora.',
    opcoes: [
      {id: 'ligadas', rotulo: 'Ligadas'},
      {id: 'desligadas', rotulo: 'Desligadas'},
    ],
  },
  {
    id: 'tema',
    rotulo: 'Tema',
    titulo: 'Qual tema usar nesta TV?',
    apoio: 'Muda as cores do fundo e dos textos do aplicativo.',
    opcoes: [
      {id: 'escuro', rotulo: 'Escuro'},
      {id: 'claro', rotulo: 'Claro'},
    ],
  },
  {
    id: 'texto',
    rotulo: 'Tamanho do texto',
    titulo: 'Qual tamanho de texto usar?',
    apoio: 'Vale para os títulos dos cartões e para o texto das matérias.',
    opcoes: [
      {id: 'padrao', rotulo: 'Padrão'},
      {id: 'grande', rotulo: 'Grande'},
    ],
  },
  {
    id: 'ajuda',
    rotulo: 'Ajuda',
    titulo: 'Como usar o controle?',
    apoio: 'Os atalhos do aplicativo.',
    opcoes: [],
    info: [
      {
        rotulo: 'Direcional e OK',
        texto: 'O direcional move o foco. O OK abre a notícia escolhida.',
      },
      {
        rotulo: 'Segurar OK',
        texto: 'Numa notícia, abre o menu com mais ações.',
      },
      {
        rotulo: 'Menu ☰',
        texto: 'Vai para a navegação à esquerda e volta dela.',
      },
      {
        rotulo: 'Voltar',
        texto: 'Fecha o menu ou a notícia aberta.',
      },
    ],
  },
  {
    id: 'conteudo',
    rotulo: 'Preferência de conteúdo',
    titulo: 'Ocultar conteúdo não adequado para adolescentes?',
    apoio: 'Vale para notícias com violência, sexo, drogas ou linguagem imprópria.',
    opcoes: [
      {id: 'mostrar', rotulo: 'Mostrar tudo'},
      {id: 'ocultar', rotulo: 'Ocultar'},
    ],
  },
  {
    id: 'relatar',
    rotulo: 'Relatar um problema',
    titulo: 'Algo não funcionou?',
    apoio: 'O aplicativo não envia relatos. Veja o que fazer.',
    opcoes: [],
    info: [
      {
        rotulo: 'Antes de tudo',
        texto: 'Confira a internet da TV e abra o aplicativo de novo.',
      },
      {
        rotulo: 'Erro numa notícia',
        texto:
          'Escreva para ouvidoria@ebc.com.br, a ouvidoria da Agência Brasil, com o título da matéria.',
      },
      {
        rotulo: 'Falha no aplicativo',
        texto: `Anote a versão (${VERSAO}), o que você fazia e o que apareceu na tela.`,
      },
    ],
  },
  {
    id: 'sobre',
    rotulo: 'Sobre',
    titulo: 'Read on TV',
    apoio: 'As notícias da Agência Brasil na TV.',
    opcoes: [],
    info: [
      {rotulo: 'Versão', texto: VERSAO},
      {
        rotulo: 'Conteúdo',
        texto:
          'Agência Brasil, da Empresa Brasil de Comunicação (EBC). Fotos de agências parceiras têm direitos próprios.',
      },
      {
        rotulo: 'Privacidade',
        texto:
          'Sem cadastro e sem coleta de dados pessoais. Suas preferências ficam só nesta TV.',
      },
    ],
  },
];

/** Destinos da coluna de navegação. Destino novo: uma entrada aqui. */
export const NAV: Destino[] = [
  {
    id: 'busca',
    rotulo: 'Busca',
    grupo: 'meio',
    icone: 'busca',
    tela: {titulo: 'Busca', botoes: [botao('pesquisar', 'Pesquisar', 'busca')]},
  },
  {id: 'inicio', rotulo: 'Início', grupo: 'meio', icone: 'inicio'},
  {
    id: 'inscricoes',
    rotulo: 'Inscrições',
    grupo: 'meio',
    icone: 'inscricoes',
    tela: {
      titulo: 'Inscrições',
      botoes: [botao('gerenciar', 'Gerenciar', 'inscricoes')],
    },
  },
  {
    id: 'salvos',
    rotulo: 'Biblioteca',
    grupo: 'meio',
    icone: 'biblioteca',
    tela: {
      titulo: 'Biblioteca',
      botoes: [botao('salvos', 'Salvos', 'biblioteca')],
    },
  },
  {
    id: 'tempo',
    rotulo: 'Tempo',
    grupo: 'meio',
    icone: 'tempo',
    tela: {
      titulo: 'Tempo',
      botoes: [botao('cidade', 'Escolher cidade', 'tempo')],
    },
  },
  {
    id: 'config',
    rotulo: 'Configurações',
    grupo: 'base',
    icone: 'configuracoes',
    tela: {titulo: 'Configurações', ajustes: AJUSTES},
  },
  {
    id: 'conta',
    rotulo: 'Conta',
    grupo: 'base',
    icone: 'conta',
    tela: {titulo: 'Conta', botoes: [botao('entrar', 'Entrar', 'conta')]},
  },
];

export const NAV_INICIO = NAV.findIndex((n) => n.id === 'inicio');

/** Menu de contexto do cartão (OK segurado). Topo volta as linhas ao começo e foca a aba. */
export const ACOES_CARTAO: AcaoCartao[] = [
  {id: 'topo', rotulo: 'Topo', icone: 'topo', grupo: 'topo'},
  {id: 'ler', rotulo: 'Ler', icone: 'ler', grupo: 'meio'},
  {id: 'salvar', rotulo: 'Salvar', icone: 'biblioteca', grupo: 'meio'},
  {id: 'ocultar', rotulo: 'Ocultar', icone: 'ocultar', grupo: 'meio'},
  {id: 'fechar', rotulo: 'Fechar', icone: 'fechar', grupo: 'base'},
];

/** Ação com o foco quando o menu abre. */
export const ACAO_INICIAL: AcaoCartao['id'] = 'ler';
