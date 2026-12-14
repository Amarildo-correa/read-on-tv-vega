import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, BackHandler, StyleSheet, View} from 'react-native';
import type {CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {useFocusEffect} from '@amazon-devices/react-navigation__native';
import type {StackScreenProps} from '@amazon-devices/react-navigation__stack';
import {Abas, focoDaAba} from '../components/Abas';
import {
  ContextoMenu,
  focoDoCartao,
  type AcoesCartao,
} from '../components/Cartao';
import {ColunaNavegacao, focoDoDestino} from '../components/ColunaNavegacao';
import {Erro, Esqueleto, FOCO_TENTAR} from '../components/EstadosCarga';
import {Linhas} from '../components/Linhas';
import {MenuContexto, focoDaAcao} from '../components/MenuContexto';
import {Recado} from '../components/Recado';
import {PainelEscolha, focoDaOpcao} from '../components/PainelEscolha';
import {TelaAjustes, focoDoAjuste} from '../components/TelaAjustes';
import {TelaDestino, focoDoBotao} from '../components/TelaDestino';
import {Trilho} from '../components/Trilho';
import {TrocaDeView} from '../components/TrocaDeView';
import {criarAdaptador} from '../app/adaptador';
import {useAjustes} from '../app/ajustes';
import {criarAntecipador} from '../app/antecipacao';
import {useColuna} from '../app/coluna';
import {useEscolhaAdiada} from '../app/escolha';
import {ContextoFoco, useControleFoco} from '../app/foco';
import {useMaterias} from '../app/materias';
import {useMenuContexto} from '../app/menuContexto';
import {useTeclasRemoto} from '../app/teclas';
import {useTemporizador} from '../app/temporizador';
import {
  ABAS,
  ABA_INICIAL,
  ABA_TODAS,
  ACAO_INICIAL,
  NAV,
  NAV_INICIO,
} from '../domain/catalogo';
import {valorDe} from '../domain/ajustes';
import {fotosAdiante} from '../domain/antecipacao';
import {montarLinhas, paraCartao} from '../domain/materias';
import {MemoriaPosicao} from '../domain/memoria';
import type {AcaoCartao, CartaoVisao, Linha} from '../domain/tipos';
import {
  antecipacao,
  cor,
  duracao,
  geo,
  linhas as listaLinhas,
  trilho,
} from '../theme/tokens';
import type {PilhaRaiz} from '../App';

type Props = StackScreenProps<PilhaRaiz, 'Inicio'>;

/** Onde começa, a partir do foco, o que as listas ainda não montaram. */
const JANELA_ADIANTE = {
  primeiraLinha: listaLinhas.renderizadas - listaLinhas.deslocadas,
  linhas: antecipacao.linhas,
  primeiroCartao: trilho.renderizados - trilho.deslocados,
  cartoes: antecipacao.cartoes,
};

/** Zonas de foco, só para decidir o que ☰ e Voltar fazem. */
type Zona = 'nav' | 'abas' | 'conteudo';

export function Inicio({navigation}: Props) {
  const {carga, carregar} = useMaterias();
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
  const {
    item: itemMenu,
    desenhado: menuDesenhado,
    abrir: abrirMenu,
    fechar: limparMenu,
    saiu: menuSaiu,
    estaAberto: menuAberto,
  } = useMenuContexto();
  const [recado, setRecado] = useState('');
  /** Muda para remontar as linhas do começo (OK numa aba). */
  const [volta, setVolta] = useState(0);
  const remontarLinhas = useCallback(() => setVolta((v) => v + 1), []);
  const sumirRecado = useTemporizador();
  const {
    escolhas,
    painel,
    desenhado: painelDesenhado,
    abrir: abrirAjuste,
    abrirPelaDireita,
    guardar: guardarAjuste,
    fechar: limparPainel,
    saiu: painelSaiu,
    noPainel,
    lembrar: lembrarAjuste,
    itemLembrado,
  } = useAjustes();

  const foco = useControleFoco();
  const memoria = useRef(new MemoriaPosicao()).current;
  const zona = useRef<Zona>('conteudo');
  const guiaColuna = useRef<React.ComponentRef<typeof TVFocusGuideView>>(null);
  const palco = useRef<React.ComponentRef<typeof TVFocusGuideView>>(null);
  const estaNaColuna = useCallback(() => zona.current === 'nav', []);
  const {
    aberta: colunaAberta,
    empurra,
    recua,
    abrir: abrirColuna,
    aoSair: aoSairColuna,
  } = useColuna(estaNaColuna);

  // Piscada de 150 ms ao trocar a aba ou remontar as linhas do começo: elas apagam e voltam.
  const pisca = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    pisca.setValue(0);
    Animated.timing(pisca, {
      toValue: 1,
      duration: duracao.pisca,
      useNativeDriver: true,
    }).start();
  }, [abaSel, volta, pisca]);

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
  // Os cartões já montados guardam o `onFocar`: ele lê as linhas atuais por aqui.
  const linhasRef = useRef(linhas);
  linhasRef.current = linhas;
  const antecipar = useRef(criarAntecipador()).current;

  const avisar = useCallback(
    (texto: string) => {
      setRecado(texto);
      sumirRecado.agendar(() => setRecado(''), duracao.recadoVisivel);
    },
    [sumirRecado],
  );

  const abrirMateria = useCallback(
    (item: CartaoVisao) => navigation.navigate('Materia', {id: item.id}),
    [navigation],
  );

  // --- Foco programático (o resto é o foco cartesiano do Vega) ---
  const destino = NAV[navIdx];

  /** Onde o foco entra no conteúdo da tela: o cartão em que a aba estava, ou o primeiro. */
  const alvoConteudo = useMemo(() => {
    return (): string => {
      if (destino.tela?.secoes) {
        return focoDoAjuste(itemLembrado(destino.tela.secoes));
      }
      if (destino.tela?.botoes) {
        return focoDoBotao(destino.tela.botoes[0].id);
      }
      if (carga.fase === 'erro') {
        return FOCO_TENTAR;
      }
      const cartao = memoria.posicao(aba.id)?.cartao ?? linhas[0]?.itens[0]?.id;
      return cartao === undefined ? focoDaAba(abaSel) : focoDoCartao(cartao);
    };
  }, [destino, carga.fase, memoria, aba.id, linhas, abaSel, itemLembrado]);

  /** Aplica a aba ou o destino que ainda esperava o foco assentar. */
  const aplicarPendente = useCallback(() => {
    const trocouNav = aplicarNav();
    const trocouAba = aplicarAba();
    return trocouNav || trocouAba;
  }, [aplicarNav, aplicarAba]);

  // Conteúdo novo na tela: se o foco estava no antigo, que acabou de sair, vai para o novo.
  // Também é daqui que sai o foco da primeira abertura.
  useEffect(() => {
    if (zona.current === 'conteudo' && !menuAberto()) {
      if (carga.fase !== 'carregando' || destino.tela) {
        foco.pedir(alvoConteudo());
      }
    }
  }, [alvoConteudo, carga.fase, destino, foco, menuAberto, volta]);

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

  /**
   * Leva o foco ao conteúdo. `doComeco`: as linhas montadas estão adiante e têm de remontar
   * antes; o foco é pedido depois, pelo efeito do conteúdo novo.
   */
  const entrarNoConteudo = useCallback(
    (doComeco: boolean) => {
      zona.current = 'conteudo';
      // Com troca pendente, quem pede o foco também é o efeito.
      if (aplicarPendente()) {
        return;
      }
      if (doComeco) {
        remontarLinhas();
      } else {
        foco.pedir(alvoConteudo());
      }
    },
    [aplicarPendente, remontarLinhas, foco, alvoConteudo],
  );

  const irParaPalco = useCallback(
    () => entrarNoConteudo(false),
    [entrarNoConteudo],
  );

  /** OK numa aba: o foco vai para o 1º cartão dela, mesmo que ela estivesse mais adiante. */
  const entrarNaAba = useCallback(
    (indice: number) => entrarNoConteudo(memoria.esquecer(ABAS[indice].id)),
    [memoria, entrarNoConteudo],
  );

  /** Fecha o menu de contexto; `devolver` leva o foco ao cartão de onde ele abriu. */
  const fecharMenu = useCallback(
    (devolver = true) => {
      limparMenu();
      if (devolver) {
        foco.pedir(alvoConteudo());
      }
    },
    [limparMenu, foco, alvoConteudo],
  );

  // --- Painel de opções de um ajuste ---
  /** Leva o foco à opção marcada do painel; false se ele está fechado. */
  const focarPainel = useCallback(() => {
    const aberto = noPainel();
    if (aberto) {
      foco.pedir(focoDaOpcao(aberto.ajuste, aberto.opcao));
    }
    return aberto !== null;
  }, [noPainel, foco]);

  useEffect(() => {
    if (painel) {
      focarPainel();
    }
  }, [painel, focarPainel]);

  /** Fecha o painel; `devolver` leva o foco ao item de onde ele abriu. */
  const fecharPainel = useCallback(
    (devolver = true) => {
      limparPainel();
      if (devolver) {
        foco.pedir(alvoConteudo());
      }
    },
    [limparPainel, foco, alvoConteudo],
  );

  const escolherOpcao = useCallback(
    (opcao: string) => {
      // O painel continua aberto. OK num painel que já está de saída não vale.
      const aberto = noPainel();
      if (aberto) {
        guardarAjuste(aberto.ajuste, opcao);
      }
    },
    [noPainel, guardarAjuste],
  );

  /** OK longo ainda apertado: o foco não sai do cartão e o menu não aceita ação. */
  const okPreso = useRef(false);
  const posSoltura = useTemporizador();

  const aoAcao = useCallback(
    (acao: AcaoCartao) => {
      const item = itemMenu;
      // OK num botão do menu que já está de saída, ou o mesmo OK que abriu o menu.
      if (item === null || okPreso.current) {
        return;
      }
      switch (acao.id) {
        case 'fechar':
          fecharMenu();
          break;
        case 'topo':
          fecharMenu(false);
          // Antes de remontar: com a zona no conteúdo, o foco iria para o 1º cartão.
          zona.current = 'abas';
          if (memoria.esquecer(aba.id)) {
            remontarLinhas();
          }
          foco.pedir(focoDaAba(abaSel));
          break;
        case 'ler':
          fecharMenu(false);
          abrirMateria(item);
          break;
        default:
          fecharMenu();
          avisar(`${acao.rotulo}: ação fora desta prévia`);
      }
    },
    [
      itemMenu,
      fecharMenu,
      memoria,
      aba.id,
      remontarLinhas,
      foco,
      abaSel,
      abrirMateria,
      avisar,
    ],
  );

  // Estável: os cartões já montados guardam este objeto.
  const acoesCartao = useMemo<AcoesCartao>(
    () => ({
      // Um segundo OK durante a transição não abre a matéria duas vezes.
      abrir: (item) => {
        if (!menuAberto() && navigation.isFocused()) {
          abrirMateria(item);
        }
      },
      segurar: (item) => {
        okPreso.current = true;
        abrirMenu(item);
      },
    }),
    [menuAberto, abrirMenu, navigation, abrirMateria],
  );

  // Só com a tecla solta o foco pode sair do cartão: se sair com o OK apertado, o
  // `Carousel` não vê a soltura e para de responder ao direcional, e o menu recebe o OK.
  const aoSoltarOk = () => {
    if (!okPreso.current) {
      return;
    }
    // Um instante depois: o cartão e o menu ainda estão tratando a mesma soltura.
    posSoltura.agendar(() => {
      okPreso.current = false;
      if (menuAberto()) {
        foco.pedir(focoDaAcao(ACAO_INICIAL));
      }
    }, duracao.trocaFoco);
  };

  // --- Teclas: ☰, ← e Voltar ---
  const alternarColuna = useCallback(() => {
    // Com o menu de contexto aberto, ☰ o troca pela coluna.
    if (menuAberto()) {
      if (!okPreso.current) {
        fecharMenu(false);
        irParaColuna();
      }
      return;
    }
    if (noPainel()) {
      fecharPainel(false);
      irParaColuna();
      return;
    }
    if (zona.current === 'nav') {
      irParaPalco();
    } else {
      irParaColuna();
    }
  }, [
    menuAberto,
    fecharMenu,
    irParaColuna,
    irParaPalco,
    noPainel,
    fecharPainel,
  ]);

  /** Leva o foco ao lugar dele: o menu, se aberto, ou a zona atual. */
  const recuperarFoco = useCallback(() => {
    if (menuAberto()) {
      // Com o OK apertado quem leva o foco ao menu é a soltura.
      return okPreso.current ? undefined : foco.pedir(focoDaAcao(ACAO_INICIAL));
    }
    if (focarPainel()) {
      return;
    }
    switch (zona.current) {
      case 'nav':
        return foco.pedir(focoDoDestino(navVista));
      case 'abas':
        return foco.pedir(focoDaAba(abaVista));
      default:
        return foco.pedir(alvoConteudo());
    }
  }, [menuAberto, focarPainel, foco, navVista, abaVista, alvoConteudo]);

  const recuperarRef = useRef(recuperarFoco);
  recuperarRef.current = recuperarFoco;

  useTeclasRemoto({
    telaAtiva: () => navigation.isFocused(),
    aoMenu: alternarColuna,
    aoSoltarOk,
    // O painel entra pela direita: ← o dispensa, como o ☰ e o Voltar.
    aoEsquerda: () => {
      if (menuAberto()) {
        fecharMenu();
      } else if (noPainel()) {
        fecharPainel();
      }
    },
    // → num item de Configurações abre as opções dele, como o OK.
    aoDireita: (apertadaEm) => {
      const secoes = destino.tela?.secoes;
      if (
        secoes &&
        zona.current === 'conteudo' &&
        !menuAberto() &&
        !noPainel()
      ) {
        abrirPelaDireita(secoes, apertadaEm);
      }
    },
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
      return () => foco.cancelar();
    }, [foco]),
  );

  // Voltar: fecha o menu, depois a coluna. Com tudo fechado, deixa o sistema sair do app.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (menuAberto()) {
          fecharMenu();
          return true;
        }
        if (noPainel()) {
          fecharPainel();
          return true;
        }
        if (zona.current === 'nav') {
          irParaPalco();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [menuAberto, fecharMenu, noPainel, fecharPainel, irParaPalco]),
  );

  const aoFocarCartao = useCallback(
    (item: CartaoVisao, linha: number, linhaId: string, coluna: number) => {
      if (menuAberto()) {
        // O menu está por cima: o foco não pode andar pelos cartões atrás dele.
        recuperarRef.current();
        return;
      }
      zona.current = 'conteudo';
      // Foco rápido demais: este cartão ainda é da aba anterior e já vai sair.
      if (aplicarPendente()) {
        return;
      }
      memoria.guardar(abaRef.current, linha, linhaId, coluna, item.id);
      antecipar(
        fotosAdiante(
          linhasRef.current,
          linha,
          coluna,
          (id) => memoria.coluna(id),
          JANELA_ADIANTE,
        ),
      );
    },
    [menuAberto, aplicarPendente, memoria, antecipar],
  );

  const aoFocarDestino = useCallback(() => {
    zona.current = 'conteudo';
    aplicarPendente();
  }, [aplicarPendente]);

  const aoFocarAjuste = useCallback(
    (id: string) => {
      // Com o painel por cima, o foco não pode andar pelos itens atrás dele.
      if (noPainel()) {
        recuperarRef.current();
        return;
      }
      lembrarAjuste(id);
      aoFocarDestino();
    },
    [noPainel, lembrarAjuste, aoFocarDestino],
  );

  const aoFocarAba = useCallback(() => {
    zona.current = 'abas';
    aplicarNav();
  }, [aplicarNav]);

  const aoFocarColuna = useCallback(
    (i: number) => {
      zona.current = 'nav';
      aplicarAba();
      apontarPalco();
      escolherNav(i);
      abrirColuna();
    },
    [aplicarAba, apontarPalco, escolherNav, abrirColuna],
  );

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
        prioritaria={index === (memoria.posicao(abaRef.current)?.linha ?? 0)}
        acoes={acoesCartao}
        onFocar={aoFocarCartao}
      />
    ),
    [colunaInicial, acoesCartao, aoFocarCartao, memoria],
  );

  const adaptadorLinhas = useMemo(() => criarAdaptador(linhas), [linhas]);

  return (
    <ContextoFoco.Provider value={foco}>
      <View style={estilos.raiz}>
        <Animated.View
          style={[estilos.palco, {transform: [{translateX: empurra}]}]}>
          <TVFocusGuideView ref={palco} autoFocus style={estilos.guia}>
            {destino.tela?.secoes ? (
              <TelaAjustes
                key={destino.id}
                titulo={destino.tela.titulo}
                secoes={destino.tela.secoes}
                escolhas={escolhas}
                onAbrir={abrirAjuste}
                onFocar={aoFocarAjuste}
              />
            ) : destino.tela ? (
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
                    <ContextoMenu.Provider value={itemMenu !== null}>
                      <Linhas
                        key={`${aba.id}:${volta}`}
                        uniqueId={`linhas-${aba.id}`}
                        dataAdapter={adaptadorLinhas}
                        renderItem={renderLinha}
                        inicial={memoria.posicao(aba.id)?.linha ?? 0}
                      />
                    </ContextoMenu.Provider>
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
                    onEntrar={entrarNaAba}
                    coluna={colunaAberta}
                  />
                </Animated.View>
              </>
            )}
          </TVFocusGuideView>
        </Animated.View>

        <TrocaDeView chave={destino.id} />

        {/* A coluna vem depois do palco e do cabeçalho: aberta, fica por cima de tudo. */}
        <ColunaNavegacao
          guiaRef={guiaColuna}
          ativo={navVista}
          aberta={colunaAberta}
          onFocarItem={aoFocarColuna}
          onEntrar={irParaPalco}
          onSairItem={aoSairColuna}
        />

        {menuDesenhado && (
          <MenuContexto
            titulo={menuDesenhado.titulo}
            aberto={itemMenu !== null}
            onAcao={aoAcao}
            onFechado={menuSaiu}
          />
        )}
        {painelDesenhado && (
          <PainelEscolha
            ajuste={painelDesenhado}
            marcada={valorDe(painelDesenhado, escolhas)}
            aberto={painel !== null}
            onEscolher={escolherOpcao}
            onFocar={() => {
              zona.current = 'conteudo';
            }}
            onFechado={painelSaiu}
          />
        )}
        <Recado texto={recado} />
      </View>
    </ContextoFoco.Provider>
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
});
