/**
 * Catálogo fixo do app: feeds, editorias, abas e destinos da coluna de navegação.
 */
import type {
  Aba,
  AcaoCartao,
  BotaoTela,
  Destino,
  SecaoAjustes,
} from './tipos';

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

const abasEditoria: Aba[] = Object.keys(EDITORIAS).map(id => ({
  id,
  rotulo: EDITORIAS[id],
}));

export const ABAS: Aba[] = [
  ...abasEditoria.filter(a => ABAS_ANTES.indexOf(a.id) !== -1),
  {id: ABA_TODAS, rotulo: 'Últimas'},
  ...abasEditoria.filter(
    a => ABAS_ANTES.indexOf(a.id) === -1 && ABAS_FIM.indexOf(a.id) === -1,
  ),
  ...abasEditoria.filter(a => ABAS_FIM.indexOf(a.id) !== -1),
];

/** "Últimas" é a aba inicial (a 2ª), não a 1ª. */
export const ABA_INICIAL = ABAS.findIndex(a => a.id === ABA_TODAS);

/** Matérias por linha (trilho). */
export const POR_LINHA = 10;

export const AVISO_EM_DESENVOLVIMENTO = 'Ação em desenvolvimento';

const botao = (
  id: string,
  rotulo: string,
  icone: BotaoTela['icone'],
): BotaoTela => ({id, rotulo, icone, aviso: AVISO_EM_DESENVOLVIMENTO});

/** Configurações, na ordem da tela. Ajuste novo: uma entrada aqui. Ainda sem efeito no app. */
export const SECOES_AJUSTES: SecaoAjustes[] = [
  {
    titulo: 'Som e movimento',
    ajustes: [
      {
        id: 'som',
        rotulo: 'Som de navegação',
        apoio: 'Estalos ao usar o controle',
        icone: 'som',
        opcoes: [
          {id: 'ligado', rotulo: 'Ligado'},
          {id: 'desligado', rotulo: 'Desligado'},
        ],
      },
      {
        id: 'animacoes',
        rotulo: 'Animações',
        apoio: 'Deslizes e transições entre telas',
        icone: 'animacoes',
        opcoes: [
          {id: 'ligadas', rotulo: 'Ligadas'},
          {id: 'desligadas', rotulo: 'Desligadas'},
        ],
      },
    ],
  },
  {
    titulo: 'Aparência',
    ajustes: [
      {
        id: 'tema',
        rotulo: 'Tema',
        apoio: 'Cores do aplicativo',
        icone: 'tema',
        opcoes: [
          {id: 'escuro', rotulo: 'Escuro'},
          {id: 'claro', rotulo: 'Claro'},
        ],
      },
      {
        id: 'texto',
        rotulo: 'Tamanho do texto',
        apoio: 'Títulos dos cartões e matérias',
        icone: 'texto',
        opcoes: [
          {id: 'padrao', rotulo: 'Padrão'},
          {id: 'grande', rotulo: 'Grande'},
        ],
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
    tela: {titulo: 'Biblioteca', botoes: [botao('salvos', 'Salvos', 'biblioteca')]},
  },
  {
    id: 'tempo',
    rotulo: 'Tempo',
    grupo: 'meio',
    icone: 'tempo',
    tela: {titulo: 'Tempo', botoes: [botao('cidade', 'Escolher cidade', 'tempo')]},
  },
  {
    id: 'config',
    rotulo: 'Configurações',
    grupo: 'base',
    icone: 'configuracoes',
    tela: {titulo: 'Configurações', secoes: SECOES_AJUSTES},
  },
  {
    id: 'conta',
    rotulo: 'Conta',
    grupo: 'base',
    icone: 'conta',
    tela: {titulo: 'Conta', botoes: [botao('entrar', 'Entrar', 'conta')]},
  },
];

export const NAV_INICIO = NAV.findIndex(n => n.id === 'inicio');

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
