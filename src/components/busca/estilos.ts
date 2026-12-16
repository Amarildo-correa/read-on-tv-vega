import {StyleSheet} from 'react-native';
import {COLUNAS} from '../../domain/busca';
import {cor, fonte, geo, tipo} from '../../theme/tokens';

export const LARGURA_TECLADO = geo.busca.tecla.w * COLUNAS;

/** Estilos da Busca, num só lugar: as peças em `components/busca/` e a tela os compartilham. */
export const estilos = StyleSheet.create({
  tela: {flex: 1},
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
  teclado: {
    width: LARGURA_TECLADO,
    marginLeft: geo.tela_destino.tituloX,
    marginTop: geo.busca.tecladoY,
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
    marginLeft: geo.tela_destino.tituloX + geo.busca.recuoTitulo,
    marginRight: geo.margemX,
    marginTop: geo.busca.historico.topo,
    marginBottom: geo.margemY,
  },
  tituloHistorico: {
    ...tipo.apoio,
    fontFamily: fonte.semi,
    color: cor.cinzaEscuro,
    includeFontPadding: false,
    marginBottom: geo.busca.historico.vao,
  },
  listaHistorico: {flex: 1},
  itemHistorico: {height: geo.busca.historico.item},
  conteudoHistorico: {flex: 1, justifyContent: 'center'},
  textoHistorico: {
    ...tipo.menuTitulo,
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
