/**
 * Esqueletos: quadros neutros e estáticos na forma do conteúdo que vem. Quem os mostra e tira é
 * a `Cobertura`. Tela nova na coluna: uma forma aqui, em `EsqueletoDestino`.
 */
import React, {memo} from 'react';
import {StyleSheet, View, type ViewStyle} from 'react-native';
import {LARGURA_TECLADO} from './busca/estilos';
import type {Tela} from '../domain/tipos';
import {cor, geo, tipo, u} from '../theme/tokens';

function Bloco({w, h, estilo}: {w: number; h: number; estilo?: ViewStyle}) {
  return <View style={[estilos.bloco, {width: w, height: h}, estilo]} />;
}

/** Linhas de cartões: o título e a foto de cada um. */
export const EsqueletoLinhas = memo(function Linhas() {
  return (
    <>
      {[0, 1].map((linha) => (
        <View key={linha} style={estilos.linha}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={estilos.cartao}>
              <View style={estilos.textoCartao}>
                <Bloco w={geo.foto.w * 0.8} h={tipo.titulo.fontSize} />
                <Bloco
                  w={geo.foto.w * 0.3}
                  h={tipo.apoio.fontSize}
                  estilo={estilos.apoioCartao}
                />
              </View>
              <Bloco w={geo.foto.w} h={geo.foto.h} />
            </View>
          ))}
        </View>
      ))}
    </>
  );
});

/** Larguras variadas, como as dos nomes das editorias. */
const LARGURAS_ABAS = [130, 110, 100, 150, 140, 120, 190, 130].map(u);

/** As abas das editorias, que chegam com a carga. */
function EsqueletoAbas() {
  return (
    <View style={estilos.abas}>
      {LARGURAS_ABAS.map((w, i) => (
        <Bloco key={i} w={w} h={tipo.aba.fontSize} />
      ))}
    </View>
  );
}

/** Opções de um ajuste: o título, a explicação e as opções. */
export const EsqueletoOpcoes = memo(function Opcoes() {
  return (
    <View style={estilos.opcoes}>
      <Bloco w={geo.ajustes.conteudo * 0.85} h={tipo.titulo.fontSize} />
      <Bloco
        w={geo.ajustes.conteudo}
        h={tipo.apoio.fontSize}
        estilo={estilos.apoio}
      />
      <View style={estilos.listaOpcoes}>
        <Bloco w={geo.navItem.w} h={geo.navItem.h} />
        <Bloco w={geo.navItem.w} h={geo.navItem.h} />
      </View>
    </View>
  );
});

/** Página de um item só de leitura: centrada, com o QR e os blocos de texto. */
export const EsqueletoPagina = memo(function Pagina() {
  return (
    <View style={estilos.pagina}>
      <View style={estilos.colunaPagina}>
        <Bloco w={geo.ajustes.conteudo * 0.6} h={tipo.titulo.fontSize} />
        <Bloco w={geo.ajustes.conteudo * 0.8} h={tipo.apoio.fontSize} />
        <Bloco w={geo.qr.quadro} h={geo.qr.quadro} />
        {[0.9, 1, 0.7].map((f) => (
          <Bloco key={f} w={geo.ajustes.conteudo * f} h={tipo.apoio.fontSize} />
        ))}
      </View>
    </View>
  );
});

/** A Matéria: duas linhas de título. */
export function EsqueletoMateria() {
  return (
    <View style={estilos.materia}>
      <Bloco w={geo.tela.w * 0.6} h={tipo.materia.fontSize} />
      <Bloco w={geo.tela.w * 0.45} h={tipo.materia.fontSize} />
    </View>
  );
}

function EsqueletoBusca() {
  return (
    <>
      <Bloco w={u(420)} h={tipo.telaTitulo.fontSize} estilo={estilos.visor} />
      <View style={estilos.teclado}>
        <Bloco w={geo.busca.atualizar.w} h={geo.busca.atualizar.h} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Bloco key={i} w={LARGURA_TECLADO} h={geo.busca.pilula.h} />
        ))}
      </View>
    </>
  );
}

function EsqueletoAjustes() {
  return (
    <>
      <Bloco
        w={u(420)}
        h={tipo.telaTitulo.fontSize}
        estilo={estilos.tituloAjustes}
      />
      <View style={estilos.listaAjustes}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Bloco
            key={i}
            w={geo.navItem.w}
            h={geo.navItem.h - geo.navItem.vao}
          />
        ))}
      </View>
      <View style={estilos.direitaAjustes}>
        <EsqueletoOpcoes />
      </View>
    </>
  );
}

type Forma = 'inicio' | 'busca' | 'ajustes' | 'botoes';

export const formaDe = (tela?: Tela): Forma =>
  !tela
    ? 'inicio'
    : tela.teclado
    ? 'busca'
    : tela.ajustes
    ? 'ajustes'
    : 'botoes';

/** O palco inteiro de um destino da coluna. Só redesenha quando a forma muda. */
export const EsqueletoDestino = memo(function Destino({forma}: {forma: Forma}) {
  switch (forma) {
    case 'inicio':
      return (
        <>
          <EsqueletoAbas />
          <View style={estilos.linhas}>
            <EsqueletoLinhas />
          </View>
        </>
      );
    case 'busca':
      return <EsqueletoBusca />;
    case 'ajustes':
      return <EsqueletoAjustes />;
    default:
      return (
        <>
          <Bloco
            w={u(360)}
            h={tipo.telaTitulo.fontSize}
            estilo={estilos.titulo}
          />
          <Bloco w={geo.navItem.w} h={geo.navItem.h} estilo={estilos.botao} />
        </>
      );
  }
});

const estilos = StyleSheet.create({
  bloco: {backgroundColor: cor.neutro},
  linhas: {position: 'absolute', left: 0, top: geo.focoY},
  linha: {flexDirection: 'row', height: geo.passoY},
  cartao: {width: geo.passoX, paddingLeft: geo.bordaFoco + geo.respiro},
  textoCartao: {
    height: geo.faixaTexto,
    justifyContent: 'flex-end',
    paddingBottom: geo.vao / 2,
  },
  apoioCartao: {marginTop: geo.navItem.vao},
  abas: {
    position: 'absolute',
    left: geo.bordaFoco + geo.respiro,
    top: geo.cabecalho - geo.aba.altura,
    height: geo.aba.altura,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: geo.aba.padding * 2 + geo.aba.vao,
  },
  titulo: {
    position: 'absolute',
    left: geo.tela_destino.tituloX,
    top: geo.margemY,
  },
  botao: {position: 'absolute', left: 0, top: geo.focoY},
  visor: {
    position: 'absolute',
    left: geo.tela_destino.tituloX + geo.busca.recuoTitulo,
    top: geo.margemY,
  },
  teclado: {
    position: 'absolute',
    left: geo.tela_destino.tituloX,
    top: geo.busca.tecladoY,
    rowGap: geo.busca.tecla.h - geo.busca.pilula.h,
  },
  tituloAjustes: {
    position: 'absolute',
    left: geo.navItem.padding,
    top: geo.margemY,
  },
  listaAjustes: {
    position: 'absolute',
    left: 0,
    top: geo.menuContexto.topo,
    rowGap:
      geo.menuContexto.item.passo - geo.menuContexto.item.h + geo.navItem.vao,
  },
  direitaAjustes: {position: 'absolute', left: geo.ajustes.lista, top: 0},
  /** A partir da divisória de Configurações. */
  opcoes: {
    position: 'absolute',
    left: geo.ajustes.recuo,
    top: geo.menuContexto.topo,
  },
  apoio: {marginTop: geo.ajustes.vaoApoio},
  listaOpcoes: {
    marginTop: geo.ajustes.vaoOpcoes,
    rowGap: geo.ajustes.entreOpcoes,
  },
  pagina: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  colunaPagina: {width: geo.ajustes.conteudo, rowGap: geo.ajustes.entreBlocos},
  materia: {
    position: 'absolute',
    left: geo.focoX,
    top: geo.focoY,
    rowGap: tipo.materia.lineHeight - tipo.materia.fontSize,
  },
});
