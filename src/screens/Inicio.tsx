import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Carousel, type CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {useFocusEffect} from '@amazon-devices/react-navigation__native';
import type {StackScreenProps} from '@amazon-devices/react-navigation__stack';
import {Abas, focoDaAba} from '../components/Abas';
import {BotaoFoco} from '../components/BotaoFoco';
import {focoDoCartao} from '../components/Cartao';
import {ColunaNavegacao, focoDoDestino} from '../components/ColunaNavegacao';
import {MenuContexto, focoDaAcao} from '../components/MenuContexto';
import {Recado} from '../components/Recado';
import {TelaDestino, focoDoBotao} from '../components/TelaDestino';
import {Trilho} from '../components/Trilho';
import {useEscolhaAdiada} from '../app/escolha';
import {ContextoFoco, useControleFoco} from '../app/foco';
import {useTeclasRemoto} from '../app/teclas';
import {
  ABAS,
  ABA_INICIAL,
  ABA_TODAS,
  ACOES_CARTAO,
  NAV,
  NAV_INICIO,
} from '../domain/catalogo';
import {materiasPorAba, montarLinhas, paraCartao} from '../domain/materias';
import {MemoriaPosicao} from '../domain/memoria';
import type {AcaoCartao, CartaoVisao, Linha, Materia} from '../domain/tipos';
import {carregarMaterias} from '../services/agenciaBrasil';
import {
  cor,
  duracao,
  fonte,
  geo,
  linhas as listaLinhas,
  tipo,
} from '../theme/tokens';
import type {PilhaRaiz} from '../App';

type Props = StackScreenProps<PilhaRaiz, 'Inicio'>;

/** O Carousel vertical só rola: sem escala no foco nem no OK (quem encolhe é o cartão). */
const ESTILO_LINHAS = {
  itemPadding: 0,
  selectedItemScaleFactor: 1,
  pressedItemScaleFactor: 1,
};

type Carga =
  | {fase: 'carregando'}
  | {fase: 'erro'; motivo: string}
  | {fase: 'pronta'; porAba: Record<string, Materia[]>};

/** Id do botão da tela de erro no controle de foco. */
const FOCO_TENTAR = 'botao:tentar';

/** Zonas de foco, só para decidir o que OK longo, ☰ e Voltar fazem. */
type Zona = 'nav' | 'abas' | 'conteudo' | 'contexto';

export function Inicio({navigation}: Props) {
  const [carga, setCarga] = useState<Carga>({fase: 'carregando'});
  const [colunaAberta, setColunaAberta] = useState(false);
  // Focar já seleciona: a aba e o destino aparecem na hora, o conteúdo só quando o foco assenta.
  const {
    vista: navVista,
    aplicada: navIdx,
    escolher: escolherNav,
    aplicarJa: aplicarNav,
  } = useEscolhaAdiada(NAV_INICIO, duracao.assentar);
  const {
    vista: abaVista,
    aplicada: abaSel,
    escolher: escolherAba,
    aplicarJa: aplicarAba,
  } = useEscolhaAdiada(ABA_INICIAL, duracao.assentar);
  const [menu, setMenu] = useState<CartaoVisao | null>(null);
  const [recado, setRecado] = useState('');

  const foco = useControleFoco();
  const memoria = useRef(new MemoriaPosicao()).current;
  const zona = useRef<Zona>('conteudo');
  const cartaoFocado = useRef<CartaoVisao | null>(null);
  const guiaColuna = useRef<React.ComponentRef<typeof TVFocusGuideView>>(null);
  const palco = useRef<React.ComponentRef<typeof TVFocusGuideView>>(null);
  const timerRecado = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerColuna = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Animações: a coluna abre (largura) e empurra o palco; as linhas piscam ao trocar de aba.
  const empurra = useRef(new Animated.Value(0)).current;
  const pisca = useRef(new Animated.Value(1)).current;
  const recua = useMemo(() => Animated.multiply(empurra, -1), [empurra]);

  const carregar = useCallback(() => {
    setCarga({fase: 'carregando'});
    carregarMaterias().then(
      (todas) => setCarga({fase: 'pronta', porAba: materiasPorAba(todas)}),
      (e: unknown) =>
        setCarga({
          fase: 'erro',
          motivo: e instanceof Error ? e.message : String(e),
        }),
    );
  }, []);

  useEffect(carregar, [carregar]);

  useEffect(
    () => () => {
      [timerRecado, timerColuna].forEach((t) => {
        if (t.current) {
          clearTimeout(t.current);
        }
      });
    },
    [],
  );

  useEffect(() => {
    const config = {
      duration: duracao.coluna,
      easing: Easing.out(Easing.quad),
    };
    Animated.timing(empurra, {
      toValue: colunaAberta ? geo.railAberta - geo.rail : 0,
      useNativeDriver: true,
      ...config,
    }).start();
  }, [colunaAberta, empurra]);

  // Piscada de 150 ms ao trocar a aba: as linhas apagam e voltam.
  useEffect(() => {
    pisca.setValue(0);
    Animated.timing(pisca, {
      toValue: 1,
      duration: duracao.pisca,
      useNativeDriver: true,
    }).start();
  }, [abaSel, pisca]);

  // Vindo do palco, o foco entra na coluna pelo item do destino atual, não pelo mais próximo.
  useEffect(() => {
    guiaColuna.current?.setDestinations([foco.no(focoDoDestino(navVista))]);
  }, [navVista, foco]);

  const aba = ABAS[abaSel];
  const abaRef = useRef(aba.id);
  abaRef.current = aba.id;
  const linhas: Linha[] = useMemo(() => {
    if (carga.fase !== 'pronta') {
      return [];
    }
    const comEditoria = aba.id === ABA_TODAS;
    const agora = Date.now();
    const cartoes = (carga.porAba[aba.id] ?? []).map((m) =>
      paraCartao(m, comEditoria, agora),
    );
    return montarLinhas(cartoes, aba.id);
  }, [carga, aba.id]);

  const avisar = useCallback((texto: string) => {
    setRecado(texto);
    if (timerRecado.current) {
      clearTimeout(timerRecado.current);
    }
    timerRecado.current = setTimeout(
      () => setRecado(''),
      duracao.recadoVisivel,
    );
  }, []);

  const abrirMateria = useCallback(
    (item: CartaoVisao) => navigation.navigate('Materia', {id: item.id}),
    [navigation],
  );

  // --- Foco programático (o resto é o foco cartesiano do Vega) ---
  const destino = NAV[navIdx];

  /** Onde o foco entra no conteúdo da tela: o cartão em que a aba estava, ou o primeiro. */
  const alvoConteudo = useMemo(() => {
    return (): string => {
      if (destino.tela) {
        return focoDoBotao(destino.tela.botoes[0].id);
      }
      if (carga.fase === 'erro') {
        return FOCO_TENTAR;
      }
      const cartao = memoria.posicao(aba.id)?.cartao ?? linhas[0]?.itens[0]?.id;
      return cartao === undefined ? focoDaAba(abaSel) : focoDoCartao(cartao);
    };
  }, [destino, carga.fase, memoria, aba.id, linhas, abaSel]);

  /** Aplica a aba ou o destino que ainda esperava o foco assentar. */
  const aplicarPendente = useCallback(() => {
    const trocouNav = aplicarNav();
    const trocouAba = aplicarAba();
    return trocouNav || trocouAba;
  }, [aplicarNav, aplicarAba]);

  // Conteúdo novo na tela: se o foco estava no antigo, que acabou de sair, vai para o novo.
  // Também é daqui que sai o foco da primeira abertura.
  useEffect(() => {
    if (zona.current === 'conteudo') {
      cartaoFocado.current = null;
      if (carga.fase !== 'carregando' || destino.tela) {
        foco.pedir(alvoConteudo());
      }
    }
  }, [alvoConteudo, carga.fase, destino, foco]);

  /** → na coluna leva ao cartão lembrado; sem isto, o foco cartesiano cairia nas abas. */
  const apontarPalco = useCallback(() => {
    const no = foco.no(alvoConteudo());
    palco.current?.setDestinations(no ? [no] : []);
  }, [foco, alvoConteudo]);

  useEffect(apontarPalco, [apontarPalco]);

  const irParaColuna = useCallback(
    () => foco.pedir(focoDoDestino(navVista)),
    [foco, navVista],
  );

  const irParaPalco = useCallback(() => {
    zona.current = 'conteudo';
    // Com troca pendente, quem pede o foco é o efeito do conteúdo novo.
    if (!aplicarPendente()) {
      foco.pedir(alvoConteudo());
    }
  }, [aplicarPendente, foco, alvoConteudo]);

  /** Fecha o menu de contexto; `devolver` leva o foco ao cartão de onde ele abriu. */
  const fecharMenu = useCallback(
    (devolver = true) => {
      setMenu(null);
      zona.current = 'conteudo';
      if (devolver) {
        foco.pedir(alvoConteudo());
      }
    },
    [foco, alvoConteudo],
  );

  const aoAcao = useCallback(
    (acao: AcaoCartao) => {
      const item = menu;
      const abre = acao.id === 'ler' && item !== null;
      fecharMenu(!abre);
      if (abre) {
        abrirMateria(item);
      } else {
        avisar(`${acao.rotulo}: ação fora desta prévia`);
      }
    },
    [menu, fecharMenu, abrirMateria, avisar],
  );

  // --- Teclas: OK longo no cartão, ☰ e Voltar ---
  const alternarColuna = useCallback(() => {
    if (menu) {
      return;
    }
    if (zona.current === 'nav') {
      irParaPalco();
    } else {
      irParaColuna();
    }
  }, [menu, irParaColuna, irParaPalco]);

  /** Leva o foco ao lugar dele na zona atual. */
  const recuperarFoco = useCallback(() => {
    switch (zona.current) {
      case 'nav':
        return foco.pedir(focoDoDestino(navVista));
      case 'abas':
        return foco.pedir(focoDaAba(abaVista));
      case 'contexto':
        return foco.pedir(focoDaAcao(ACOES_CARTAO[0].id));
      default:
        return foco.pedir(alvoConteudo());
    }
  }, [foco, navVista, abaVista, alvoConteudo]);

  const recuperarRef = useRef(recuperarFoco);
  recuperarRef.current = recuperarFoco;

  const {pressSuprimido, reiniciar} = useTeclasRemoto({
    telaAtiva: () => navigation.isFocused(),
    longoAtivo: () =>
      zona.current === 'conteudo' && cartaoFocado.current !== null,
    aoSegurar: () => {
      if (cartaoFocado.current) {
        zona.current = 'contexto';
        setMenu(cartaoFocado.current);
      }
    },
    aoSoltarLongo: () => {
      if (zona.current === 'contexto') {
        recuperarFoco();
      }
    },
    aoMenu: alternarColuna,
    aoNavegar: () => {
      if (carga.fase !== 'carregando') {
        foco.conferir(recuperarFoco);
      }
    },
  });

  // Ao reassumir a tela (volta da Matéria), o Vega não devolve o foco: quem devolve é o Início.
  const jaAbriu = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (jaAbriu.current) {
        recuperarRef.current();
      }
      jaAbriu.current = true;
      return () => {
        foco.cancelar();
        reiniciar();
      };
    }, [foco, reiniciar]),
  );

  // Voltar: fecha o menu, depois a coluna. Com tudo fechado, deixa o sistema sair do app.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (menu) {
          fecharMenu();
          return true;
        }
        if (zona.current === 'nav') {
          irParaPalco();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [menu, fecharMenu, irParaPalco]),
  );

  // OK solto depois de um OK longo não abre a matéria por baixo do menu; e um OK repetido
  // durante a transição não abre a segunda.
  const aoAbrirCartao = useCallback(
    (item: CartaoVisao) => {
      if (!pressSuprimido() && navigation.isFocused()) {
        abrirMateria(item);
      }
    },
    [pressSuprimido, navigation, abrirMateria],
  );

  const aoFocarCartao = useCallback(
    (item: CartaoVisao, linha: number, linhaId: string, coluna: number) => {
      if (zona.current === 'contexto') {
        // O menu está por cima: o foco não pode andar pelos cartões atrás dele.
        recuperarRef.current();
        return;
      }
      zona.current = 'conteudo';
      // Foco rápido demais: este cartão ainda é da aba anterior e já vai sair.
      if (aplicarPendente()) {
        return;
      }
      cartaoFocado.current = item;
      memoria.guardar(abaRef.current, linha, linhaId, coluna, item.id);
    },
    [aplicarPendente, memoria],
  );

  const aoFocarDestino = useCallback(() => {
    zona.current = 'conteudo';
    aplicarPendente();
  }, [aplicarPendente]);

  const aoFocarAba = useCallback(() => {
    zona.current = 'abas';
    aplicarNav();
  }, [aplicarNav]);

  const aoFocarColuna = useCallback(
    (i: number) => {
      zona.current = 'nav';
      aplicarAba();
      apontarPalco();
      if (timerColuna.current) {
        clearTimeout(timerColuna.current);
      }
      escolherNav(i);
      setColunaAberta(true);
    },
    [aplicarAba, apontarPalco, escolherNav],
  );

  // Sair de um item da coluna só fecha se o foco não foi para outro item dela.
  const aoSairColuna = useCallback(() => {
    if (timerColuna.current) {
      clearTimeout(timerColuna.current);
    }
    timerColuna.current = setTimeout(() => {
      if (zona.current !== 'nav') {
        setColunaAberta(false);
      }
    }, duracao.trocaFoco);
  }, []);

  const colunaInicial = useCallback(
    (linhaId: string) => memoria.coluna(linhaId),
    [memoria],
  );

  const renderLinha = useCallback(
    ({item, index}: CarouselRenderInfo<Linha>) => (
      <Trilho
        linha={item}
        indice={index}
        colunaInicial={colunaInicial}
        onAbrir={aoAbrirCartao}
        onFocar={aoFocarCartao}
      />
    ),
    [colunaInicial, aoAbrirCartao, aoFocarCartao],
  );

  const adaptadorLinhas = useMemo(
    () => ({
      getItem: (i: number) =>
        i >= 0 && i < linhas.length ? linhas[i] : undefined,
      getItemCount: () => linhas.length,
      getItemKey: (info: CarouselRenderInfo<Linha>) => info.item.id,
      notifyDataError: () => false,
    }),
    [linhas],
  );

  return (
    <ContextoFoco.Provider value={foco}>
      <View style={estilos.raiz}>
        <Animated.View
          style={[estilos.palco, {transform: [{translateX: empurra}]}]}>
          <TVFocusGuideView ref={palco} autoFocus style={estilos.guia}>
            {destino.tela ? (
              <TelaDestino
                key={destino.id}
                tela={destino.tela}
                onAviso={avisar}
                onFocar={aoFocarDestino}
              />
            ) : (
              <>
                <Animated.View style={[estilos.linhas, {opacity: pisca}]}>
                  {carga.fase === 'carregando' && <Esqueleto />}
                  {carga.fase === 'erro' && (
                    <Erro motivo={carga.motivo} onTentar={carregar} />
                  )}
                  {carga.fase === 'pronta' && (
                    <Carousel<Linha>
                      key={aba.id}
                      uniqueId={`linhas-${aba.id}`}
                      dataAdapter={adaptadorLinhas}
                      renderItem={renderLinha}
                      orientation="vertical"
                      containerStyle={estilos.carouselLinhas}
                      initialStartIndex={memoria.posicao(aba.id)?.linha ?? 0}
                      renderedItemsCount={listaLinhas.renderizadas}
                      numOffsetItems={listaLinhas.deslocadas}
                      selectionStrategy="anchored"
                      itemStyle={ESTILO_LINHAS}
                      animationDuration={{
                        itemScrollDuration: duracao.passoLinha,
                      }}
                    />
                  )}
                </Animated.View>
                {/* Depois das linhas: o cabeçalho opaco cobre os cartões que rolam para cima. Dentro do guia do palco (o ↓ alcança os cartões), mas fixo na tela: cancela o empurrão. */}
                <Animated.View
                  pointerEvents="box-none"
                  style={[
                    estilos.cabecalho,
                    {transform: [{translateX: recua}]},
                  ]}>
                  <Abas
                    selecionada={abaVista}
                    onSelecionar={escolherAba}
                    onFocar={aoFocarAba}
                    coluna={colunaAberta}
                  />
                </Animated.View>
              </>
            )}
          </TVFocusGuideView>
        </Animated.View>

        {/* A coluna vem depois do palco e do cabeçalho: aberta, fica por cima de tudo. */}
        <ColunaNavegacao
          guiaRef={guiaColuna}
          ativo={navVista}
          aberta={colunaAberta}
          onFocarItem={aoFocarColuna}
          onSairItem={aoSairColuna}
        />

        {menu && (
          <MenuContexto
            titulo={menu.titulo}
            onAcao={(acao) => !pressSuprimido() && aoAcao(acao)}
          />
        )}
        <Recado texto={recado} />
      </View>
    </ContextoFoco.Provider>
  );
}

/** Esqueleto do Início: quadros neutros no lugar das fotos, até o RSS chegar. */
function Esqueleto() {
  return (
    <View style={estilos.esqueleto}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={estilos.esqueletoCartao} />
      ))}
    </View>
  );
}

function Erro({motivo, onTentar}: {motivo: string; onTentar: () => void}) {
  return (
    <View style={estilos.erro}>
      <Text style={estilos.erroTexto}>
        {`Não foi possível carregar a Agência Brasil (${motivo}).`}
      </Text>
      <BotaoFoco
        icone="ler"
        rotulo="Tentar de novo"
        foco={FOCO_TENTAR}
        onPress={onTentar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: {flex: 1, backgroundColor: cor.fundo, overflow: 'hidden'},
  /** O palco começa na borda da coluna fechada; o conteúdo recua até a margem de foco. */
  palco: {
    position: 'absolute',
    left: geo.rail,
    top: 0,
    bottom: 0,
    width: geo.tela.w - geo.rail,
    paddingLeft: geo.focoX - geo.rail,
    backgroundColor: cor.fundo,
  },
  guia: {flex: 1},
  /** Origem na borda da tela: o palco começa em `focoX`. */
  cabecalho: {
    position: 'absolute',
    left: -geo.focoX,
    top: 0,
    width: geo.tela.w,
    height: geo.cabecalho,
    backgroundColor: cor.fundo,
  },
  linhas: {flex: 1, marginTop: geo.focoY},
  carouselLinhas: {width: '100%', height: geo.tela.h - geo.focoY},
  esqueleto: {flexDirection: 'row'},
  esqueletoCartao: {
    width: geo.foto.w,
    height: geo.foto.h,
    marginTop: geo.faixaTexto,
    marginRight: geo.vao + geo.bordaFoco * 2,
    backgroundColor: cor.neutro,
  },
  erro: {paddingTop: geo.margemY},
  erroTexto: {
    ...tipo.erro,
    fontFamily: fonte.media,
    color: cor.suave,
    marginBottom: geo.margemY,
    includeFontPadding: false,
  },
});
