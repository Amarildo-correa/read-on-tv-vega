/** Tipos de dados do app, num só lugar. */

/** Matéria já lida do RSS. */
export interface Materia {
  titulo: string;
  /** Número do `guid` (id da matéria no site): identidade e chave das listas. */
  id: string;
  /** URL da foto, ou '' se não houver. */
  imagem: string;
  /** Publicação em ms (epoch); NaN se inválida. */
  data: number;
  /** Id do feed de origem. */
  editoria: string;
}

/** Texto pronto para desenhar um cartão. */
export interface CartaoVisao {
  id: string;
  titulo: string;
  /** Rótulo em maiúsculas, ou '' (dentro de uma editoria). */
  editoria: string;
  /** Tempo relativo. */
  apoio: string;
  imagem: string;
}

/** Linha (trilho) de cartões. */
export interface Linha<T = CartaoVisao> {
  id: string;
  itens: T[];
}

export interface Aba {
  id: string;
  rotulo: string;
}

/** Nome do ícone: um dos traçados de components/Icone. */
export type NomeIcone =
  | 'atualizar'
  | 'inicio'
  | 'busca'
  | 'inscricoes'
  | 'biblioteca'
  | 'tempo'
  | 'configuracoes'
  | 'conta'
  | 'ler'
  | 'ocultar'
  | 'voltar'
  | 'topo'
  | 'fechar'
  | 'check'
  | 'apagar'
  | 'historico';

export interface BotaoTela {
  id: string;
  rotulo: string;
  icone: NomeIcone;
  /** Recado mostrado pelo OK no botão. */
  aviso: string;
}

/**
 * Item de Configurações. Com opções, uma delas vale (a primeira é o padrão). Só de leitura,
 * `opcoes` é vazia e há `info`.
 */
export interface Ajuste {
  id: string;
  /** Nome na coluna da esquerda. */
  rotulo: string;
  /** Título e explicação na coluna da direita. */
  titulo: string;
  apoio: string;
  opcoes: {id: string; rotulo: string}[];
  /** Textos podem ter `{codigo}` e `{carga}` (domain/diagnostico), preenchidos na tela. */
  info?: InfoAjuste[];
  /** Cartão com QR code à direita do texto, para continuar no celular. */
  qr?: QrAjuste;
}

export interface InfoAjuste {
  rotulo: string;
  texto: string;
  /** Texto em destaque, grande (o código de diagnóstico). */
  destaque?: boolean;
}

export interface QrAjuste {
  /** Endereço no QR; pode ter `{codigo}`. */
  url: string;
  titulo: string;
  legenda: string;
  /** Endereço para digitar, sem `https://`. */
  endereco: string;
}

/** Tela de um destino da coluna: título e botões em coluna, os ajustes em duas colunas, ou o teclado da Busca. */
export interface Tela {
  titulo: string;
  botoes?: BotaoTela[];
  ajustes?: Ajuste[];
  /** Teclado desenhado pelo app, com o texto digitado à direita. */
  teclado?: boolean;
}

/** Destino da coluna de navegação. Sem `tela`, o conteúdo é o do Início. */
export interface Destino {
  id: string;
  rotulo: string;
  grupo: 'meio' | 'base';
  icone: NomeIcone;
  tela?: Tela;
}

/** Ação do menu de contexto do cartão. */
export interface AcaoCartao {
  id: 'topo' | 'ler' | 'salvar' | 'ocultar' | 'fechar';
  /** Onde fica no painel: em cima, no meio ou embaixo. */
  grupo: 'topo' | 'meio' | 'base';
  rotulo: string;
  icone: NomeIcone;
}
