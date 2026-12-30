/**
 * Tokens do design system: fonte única de cores, tipografia, medidas e tempos.
 * Nenhum componente usa número ou cor solta: tudo vem daqui.
 *
 * As medidas são em px da tela de 1920×1080 (o desenho do app) e passam por `u()`, que as
 * converte para as unidades do layout do React Native na largura real da tela.
 */
import {Dimensions} from 'react-native';

const LARGURA_DESENHO = 1920;

/** Fator desenho → unidades do RN, calculado uma vez com a largura da janela. */
export const fator = Dimensions.get('window').width / LARGURA_DESENHO;

/** Converte px do desenho 1920×1080 para as unidades do layout. */
export const u = (px: number): number => px * fator;

export const cor = {
  fundo: '#121212',
  neutro: '#303030', // quadro da foto antes de carregar
  tinta: '#EBEBEB', // estado ativado
  repouso: '#C4C4C4', // botões em repouso, apoio e título
  suave: '#B3B3B3', // aviso de erro
  cinzaEscuro: '#7A7A7A', // título no menu de contexto
  roxo: '#9B87FF', // marca
  foco: '#F5C542', // EXCLUSIVO do foco do controle
  regua: '#525252', // régua sob as abas
  divisoria: '#2A2A2A', // entre as colunas de Configurações
  painel: '#1F1F1F', // menu de contexto e alerta de diálogo
  veu: 'rgba(0,0,0,0.6)', // escurece o palco atrás do menu de contexto
  qrFundo: '#FFFFFF', // QR code: fundo claro, para qualquer câmera ler
  qrTinta: '#121212',
} as const;

/** Famílias: o nome é o do arquivo na CDN e o do registro no sistema (services/fontes.ts). */
export const fonte = {
  media: 'Inter-Medium',
  semi: 'Inter-SemiBold',
  negrito: 'Inter-Bold',
} as const;

export const tipo = {
  titulo: {fontSize: u(42), lineHeight: u(52.5), letterSpacing: u(-0.42)},
  apoio: {fontSize: u(26), lineHeight: u(32)},
  editoria: {fontSize: u(26), lineHeight: u(32), letterSpacing: u(1.56)},
  aba: {fontSize: u(36), lineHeight: u(67)},
  nav: {fontSize: u(36), lineHeight: u(84)},
  menuTitulo: {fontSize: u(30), lineHeight: u(40)},
  historicoTitulo: {fontSize: u(40), lineHeight: u(52)},
  historico: {fontSize: u(36), lineHeight: u(46)},
  logo: {fontSize: u(86), letterSpacing: u(-1.72)},
  recado: {fontSize: u(28), lineHeight: u(36)},
  erro: {fontSize: u(36), lineHeight: u(48)},
  telaTitulo: {fontSize: u(56), lineHeight: u(68)},
  /** Texto miúdo do cartão do QR. */
  legenda: {fontSize: u(22), lineHeight: u(28)},
  /** Código de diagnóstico. */
  codigo: {fontSize: u(42), lineHeight: u(52), letterSpacing: u(4.2)},
  materia: {fontSize: u(56), lineHeight: u(70)},
} as const;

export const geo = {
  tela: {w: u(1920), h: u(1080)},
  margemX: u(96),
  margemY: u(54),
  rail: u(208),
  railAberta: u(480),
  focoX: u(216),
  focoY: u(150),
  cartao: u(760),
  vao: u(40),
  entreLinhas: u(80),
  bordaFoco: u(6),
  respiro: u(6),
  faixaTexto: u(157),
  /** Faixa do título (alinhado embaixo) e topo da linha de apoio, dentro do cartão. */
  faixaTitulo: u(105),
  apoioY: u(113),
  moldura: u(392),
  foto: {w: u(736), h: u(368)},
  alturaCartao: u(549),
  /** Largura do cartão no trilho + vão entre cartões. */
  passoX: u(800),
  /** Altura da linha do trilho + espaço entre linhas. */
  passoY: u(629),
  traco: u(6),
  aba: {altura: u(67), padding: u(28), vao: u(12)},
  regua: u(2),
  navItem: {
    w: u(320),
    h: u(84),
    padding: u(20),
    icone: u(48),
    vaoIcone: u(24),
    vao: u(12),
  },
  menuContexto: {
    w: u(480),
    item: {w: u(320), h: u(84), passo: u(90)},
    topo: u(324),
  },
  /** Alerta de diálogo, centrado na tela. */
  dialogo: {
    w: u(800),
    padding: u(48),
    vaoMensagem: u(16),
    vaoBotoes: u(40),
    entreBotoes: u(24),
  },
  /** Topo do 2º grupo da coluna (Configurações, Conta). */
  navBase: u(846),
  tela_destino: {tituloX: u(28), passo: u(90)},
  /** Busca: a célula do teclado (8 colunas), o topo dele (abaixo do texto) e os botões de ação. */
  busca: {
    tecla: {w: u(88), h: u(84)},
    letra: u(40),
    tecladoY: u(190),
    /** Do começo da tecla ao começo da letra A (centrada na casa): alinha o título com ela. */
    recuoTitulo: u(30),
    pilula: {h: u(64), vao: u(12)},
    /** Botão Atualizar do histórico, acima do teclado: o tamanho e o vão até a 1ª linha de teclas. */
    atualizar: {w: u(280), h: u(64), vao: u(24), icone: u(36)},
    /**
     * Histórico, na coluna à direita: o vão até o teclado, o do título, o entre itens, o ícone e
     * o respiro de cada item. A coluna (`lista`) vai do topo do teclado ao pé da tela, menos
     * o título.
     */
    historico: {
      vaoColuna: u(96),
      vao: u(16),
      entre: u(20),
      icone: u(40),
      recuoIcone: u(16),
      padV: u(12),
      lista: u(822),
    },
  },
  /** Configurações: a coluna dos ajustes, a divisória e a das opções. */
  ajustes: {
    lista: u(560),
    recuo: u(96),
    conteudo: u(760),
    entreBlocos: u(32),
    vaoApoio: u(16),
    vaoOpcoes: u(64),
    /** Do maior rótulo do grupo ao check. */
    vaoCheck: u(32),
    entreOpcoes: u(24),
    /** Da explicação ao QR, e do QR aos blocos. */
    vaoQr: u(48),
  },
  /** Barra de rolagem: largura, altura mínima do polegar e quanto ↑ e ↓ rolam. */
  rolagem: {barra: u(8), minimo: u(48), passo: u(240)},
  /** Cartão do QR: o quadro branco, a margem dele (zona de silêncio) e o texto ao lado. */
  qr: {quadro: u(256), margem: u(16), vaoTexto: u(32), vaoLegenda: u(8)},
  recado: {margem: u(96), padX: u(32), padY: u(20)},
  cabecalho: u(110),
} as const;

export const duracao = {
  /** Tempo mínimo da splash nativa (`assets/raw/SplashScreenImages.zip`) na tela. */
  abertura: 2000,
  coluna: 280,
  /** Deslize das listas: um passo, em segundos (a unidade do Carousel). */
  passoCartao: 0.3,
  passoLinha: 0.3,
  passoAba: 0.25,
  /** Folga, em ms, para saber se o foco saiu da zona ou só foi para o item ao lado. */
  trocaFoco: 60,
  /** Depois de o app pedir o foco, a chegada dele não soa. */
  semSomFoco: 200,
  recado: 200,
  recadoVisivel: 4500,
  /** OK segurado por este tempo num cartão abre o menu de contexto. */
  segurarOk: 400,
  /**
   * Pausa numa aba ou num destino antes de montar o conteúdo dele, em ms. Fica acima da
   * repetição da tecla segurada (~200 ms), para as abas do caminho não montarem.
   */
  assentar: 240,
  /**
   * Espera, em ms, antes de o esqueleto aparecer sobre uma troca que ainda não terminou. Fica
   * acima de `assentar` mais a montagem: troca rápida mostra só o fundo, sem lampejo.
   */
  esqueleto: 450,
  /** Pedido de foco: intervalo entre tentativas e prazo total, em ms. */
  focoTentativa: 60,
  focoLimite: 3000,
  pressAperta: 90,
  pressSolta: 120,
  /** Espera entre soltar o OK e a ação, para o encolher aparecer. */
  confirmar: 150,
} as const;

/** Escala com o OK apertado. Cartão: `press`. Botões: `pressBotao`. */
export const escala = {press: 0.96, pressBotao: 0.94} as const;

/** Quantos cartões cada trilho monta de uma vez (reciclagem do Carousel). */
export const trilho = {
  renderizados: 6,
  deslocados: 1,
} as const;

/** Quantas linhas de cartões ficam montadas: a atual, a anterior e as que cabem abaixo. */
export const linhas = {renderizadas: 4, deslocadas: 1} as const;

/** Fotos baixadas antes, além do que as listas já montam: linhas abaixo e cartões à direita. */
export const antecipacao = {linhas: 2, cartoes: 3} as const;

/** Quantas abas ficam montadas: as que cabem na tela e os peeks da esquerda. */
export const abas = {renderizadas: 12, deslocadas: 2} as const;

export default {cor, fonte, tipo, geo, duracao, escala, trilho, linhas, abas};
