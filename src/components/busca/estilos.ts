import {StyleSheet} from 'react-native';
import {COLUNAS} from '../../domain/busca';
import {cor, fonte, geo, tipo} from '../../theme/tokens';

export const LARGURA_TECLADO = geo.busca.tecla.w * COLUNAS;

/** Estilos da Busca, num só lugar: as peças em `components/busca/` e a tela os compartilham. */
export const estilos = StyleSheet.create({
  tela: {flex: 1, flexDirection: 'row'},
  /** Camada dos resultados: opaca, do pé do título ao pé da tela; o cartão alinha com o título. */
  resultados: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: geo.focoY,
    bottom: 0,
    paddingLeft:
      geo.tela_destino.tituloX +
      geo.busca.recuoTitulo -
      geo.bordaFoco -
      geo.respiro,
    backgroundColor: cor.fundo,
    overflow: 'hidden',
  },
  visor: {
    position: 'absolute',
    left: geo.tela_destino.tituloX + geo.busca.recuoTitulo,
    right: geo.margemX,
    top: geo.margemY,
  },
  texto: {
    ...tipo.telaTitulo,
    fontFamily: fonte.negrito,
    color: cor.tinta,
    includeFontPadding: false,
  },
  dica: {color: cor.cinzaEscuro},
  /** O botão Atualizar e, abaixo dele, o teclado. */
  colunaTeclado: {
    width: LARGURA_TECLADO,
    marginLeft: geo.tela_destino.tituloX,
    marginTop: geo.busca.tecladoY,
  },
  teclado: {width: LARGURA_TECLADO, marginTop: geo.busca.atualizar.vao},
  guiaAtualizar: {width: geo.busca.atualizar.w},
  atualizar: {
    width: geo.busca.atualizar.w,
    height: geo.busca.atualizar.h,
    backgroundColor: cor.neutro,
    overflow: 'hidden',
  },
  conteudoAtualizar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: geo.busca.historico.recuoIcone,
  },
  textoAtualizar: {
    fontSize: geo.busca.letra * 0.7,
    letterSpacing: geo.traco / 3,
    fontFamily: fonte.semi,
    includeFontPadding: false,
  },
  linha: {flexDirection: 'row', height: geo.busca.tecla.h},
  vazio: {width: geo.busca.tecla.w, height: geo.busca.tecla.h},
  celula: {
    height: geo.busca.tecla.h,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  camadas: {flex: 1},
  pilula: {
    height: geo.busca.pilula.h,
    marginRight: geo.busca.pilula.vao,
    backgroundColor: cor.neutro,
    overflow: 'hidden',
  },
  conteudo: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  letra: {
    fontSize: geo.busca.letra,
    fontFamily: fonte.semi,
    includeFontPadding: false,
  },
  palavra: {fontSize: geo.busca.letra * 0.7, letterSpacing: geo.traco / 3},
  sublinhado: {
    textDecorationLine: 'underline',
    textDecorationColor: cor.foco,
    textDecorationStyle: 'solid',
  },
  historico: {
    flex: 1,
    marginLeft: geo.busca.historico.vaoColuna,
    marginRight: geo.margemX,
    marginTop: geo.busca.tecladoY,
  },
  tituloHistorico: {
    ...tipo.historicoTitulo,
    fontFamily: fonte.semi,
    color: cor.tinta,
    includeFontPadding: false,
    marginBottom: geo.busca.historico.vao,
  },
  listaHistorico: {width: '100%', height: geo.busca.historico.lista},
  /** Sem altura fixa: cada item tem a das suas 1 ou 2 linhas, e o vão é o mesmo entre todos. */
  celulaHistorico: {width: '100%'},
  itemHistorico: {alignSelf: 'flex-start', maxWidth: '100%'},
  conteudoHistorico: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    columnGap: geo.busca.historico.recuoIcone,
    paddingVertical: geo.busca.historico.padV,
    paddingHorizontal: geo.busca.historico.recuoIcone,
  },
  /** Alinha o ícone com o centro da 1ª linha do texto. */
  iconeHistorico: {
    marginTop: (tipo.historico.lineHeight - geo.busca.historico.icone) / 2,
  },
  textoHistorico: {
    ...tipo.historico,
    flexShrink: 1,
    fontFamily: fonte.semi,
    includeFontPadding: false,
  },
  faixa: {
    position: 'absolute',
    height: geo.busca.tecla.h,
    flexDirection: 'row',
    backgroundColor: cor.painel,
  },
});
