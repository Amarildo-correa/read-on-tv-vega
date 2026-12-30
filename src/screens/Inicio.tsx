import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, BackHandler, StyleSheet, View} from 'react-native';
import type {CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import {
  TVFocusGuideView,
  useComponentInstance,
} from '@amazon-devices/react-native-kepler';
import {FocoNativo} from '@amazon-devices/foco-nativo';
import {useFocusEffect} from '@amazon-devices/react-navigation__native';
import type {StackScreenProps} from '@amazon-devices/react-navigation__stack';
import {Abas, focoDaAba} from '../components/Abas';
import {
  ContextoMenu,
  focoDoCartao,
  type AcoesCartao,
} from '../components/Cartao';
import {ColunaNavegacao, focoDoDestino} from '../components/ColunaNavegacao';
import {Cobertura} from '../components/Cobertura';
import {
  EsqueletoDestino,
  EsqueletoLinhas,
  formaDe,
} from '../components/Esqueletos';
import {Erro, FOCO_TENTAR} from '../components/EstadosCarga';
import {Linhas} from '../components/Linhas';
import {MenuContexto, focoDaAcao} from '../components/MenuContexto';
import {DialogoAlerta, FOCO_CANCELAR} from '../components/DialogoAlerta';
import {Recado} from '../components/Recado';
import {ouvirAvisos} from '../app/avisos';
import {TelaAjustes, focoDoAjuste} from '../components/TelaAjustes';
import {TelaBusca} from '../components/TelaBusca';
import {FOCO_ATUALIZAR, focoDaTecla} from '../app/buscaFoco';
import {ouvirBuscas, pedir, type BuscaPedida} from '../app/pedidos';
import {TelaDestino, focoDoBotao} from '../components/TelaDestino';
import {Trilho} from '../components/Trilho';
import {criarAdaptador} from '../app/adaptador';
import {criarAntecipador} from '../app/antecipacao';
import {useColuna} from '../app/coluna';
import {useEscolhaAdiada} from '../app/escolha';
import {ContextoFoco, useControleFoco} from '../app/foco';
import {useMaterias} from '../app/materias';
import {useMenuContexto} from '../app/menuContexto';
import {useDialogoSaida} from '../app/dialogoSaida';
import {useTeclasRemoto} from '../app/teclas';
import {useTemporizador} from '../app/temporizador';
import {ABA_TODAS, ACAO_INICIAL, NAV, NAV_INICIO} from '../domain/catalogo';
import {MemoriaAjustes} from '../domain/ajustes';
import {TECLA_PESQUISAR} from '../domain/busca';
import {lerEscolhas} from '../services/preferencias';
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

const NAV_BUSCA = NAV.findIndex((n) => n.id === 'busca');

/** Saídas do teclado da Busca: a esquerda leva ao botão Busca da coluna de navegação. */
const SAIDAS_BUSCA = {
  esquerda: focoDoDestino(NAV_BUSCA),
};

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
    pronta: navPronta,
    escolher: escolherNav,
    aplicarJa: aplicarNav,
  } = useEscolhaAdiada(NAV_INICIO, duracao.assentar);
  const {
    vista: abaVista,
    aplicada: abaSel,
    pronta: abaPronta,
    escolher: escolherAba,
    aplicarJa: aplicarAba,
  } = useEscolhaAdiada<string>(ABA_TODAS, duracao.assentar);
  const {
    item: itemMenu,
    desenhado: menuDesenhado,
    abrir: abrirMenu,
    fechar: limparMenu,
    saiu: menuSaiu,
    estaAberto: menuAberto,
  } = useMenuContexto();
  /** A última busca (teclado, voz ou deep link); vale enquanto a Busca está na tela. */
  const [busca, setBusca] = useState<BuscaPedida | null>(null);
  /** Os resultados estão por cima do teclado; o Voltar os tira, sem desmontar a Busca. */
  const [comResultados, setComResultados] = useState(false);
  /** Onde o foco entra na Busca: o cartão em que estava, ou PESQUISAR sem os resultados. */
  const focoBusca = useRef<string | undefined>(undefined);
  const [recado, setRecado] = useState('');
  /** Muda para remontar as linhas do começo (OK numa aba). */
  const [volta, setVolta] = useState(0);
  const remontarLinhas = useCallback(() => setVolta((v) => v + 1), []);
  const sumirRecado = useTemporizador();

  const foco = useControleFoco();
  const {
    visivel: saidaVisivel,
    estaAberto: saidaAberta,
    abrir: abrirSaida,
    fechar: limparSaida,
  } = useDialogoSaida(foco);
  const memoria = useRef(new MemoriaPosicao()).current;
  const memoriaAjustes = useRef(new MemoriaAjustes()).current;
  useEffect(() => {
    memoriaAjustes.carregar(lerEscolhas());
  }, [memoriaAjustes]);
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

  // Vindo do palco, o foco entra na coluna pelo item do destino atual, não pelo mais próximo.
  useEffect(() => {
    guiaColuna.current?.setDestinations([foco.no(focoDoDestino(navVista))]);
  }, [navVista, foco]);

  const abaRef = useRef(abaSel);
  abaRef.current = abaSel;
  const linhas: Linha[] = useMemo(() => {
    if (carga.fase !== 'pronta') {
      return [];
    }
    const comEditoria = abaSel === ABA_TODAS;
    const agora = Date.now();
    const cartoes = (carga.porAba[abaSel] ?? []).map((m) =>
      paraCartao(m, comEditoria, agora),
    );
    return montarLinhas(cartoes, abaSel);
  }, [carga, abaSel]);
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
  // Recados de quem não tem tela (a gravação de voz) saem no mesmo toast.
  useEffect(() => ouvirAvisos(avisar), [avisar]);

  // O foco, quem leva é o efeito do conteúdo.
  useEffect(
    () =>
      ouvirBuscas((pedida) => {
        limparMenu();
        limparSaida();
        zona.current = 'conteudo';
        const [primeira] = pedida.materias;
        focoBusca.current = primeira
          ? focoDoCartao(primeira.id)
          : focoDaTecla(TECLA_PESQUISAR);
        escolherNav(NAV_BUSCA);
        aplicarNav();
        setBusca(pedida);
        setComResultados(primeira !== undefined);
      }),
    [limparMenu, limparSaida, escolherNav, aplicarNav],
  );

  const pesquisar = useCallback(
    (texto: string) => {
      if (texto.trim() === '') {
        avisar('Digite o que você quer pesquisar');
      } else {
        pedir({acao: 'procurar', texto: texto.trim()});
      }
    },
    [avisar],
  );

  const abrirMateria = useCallback(
    (item: CartaoVisao) => navigation.navigate('Materia', {id: item.id}),
    [navigation],
  );

  // --- Foco programático (o resto é o foco cartesiano do Vega) ---
  const destino = NAV[navIdx];
  /** false: o palco não tem conteúdo montado, só o esqueleto do destino focado. */
  const palcoPronto =
    navPronta && (destino.tela !== undefined || carga.fase !== 'carregando');

  /** Onde o foco entra no conteúdo da tela: o cartão em que a aba estava, ou o primeiro. */
  const alvoConteudo = useMemo(() => {
    return (): string => {
      if (destino.tela?.ajustes) {
        return focoDoAjuste(destino.tela.ajustes[memoriaAjustes.ultimo].id);
      }
      if (destino.tela?.teclado) {
        return focoBusca.current ?? FOCO_ATUALIZAR;
      }
      if (destino.tela?.botoes) {
        return focoDoBotao(destino.tela.botoes[0].id);
      }
      if (carga.fase === 'erro') {
        return FOCO_TENTAR;
      }
      const cartao = memoria.posicao(abaSel)?.cartao ?? linhas[0]?.itens[0]?.id;
      return cartao === undefined ? focoDaAba(abaSel) : focoDoCartao(cartao);
    };
  }, [destino, carga.fase, memoria, abaSel, linhas, memoriaAjustes]);

  /** Aplica a aba ou o destino que ainda esperava o foco assentar. */
  const aplicarPendente = useCallback(() => {
    const trocouNav = aplicarNav();
    const trocouAba = aplicarAba();
    return trocouNav || trocouAba;
  }, [aplicarNav, aplicarAba]);

  // Conteúdo novo na tela: se o foco estava no antigo, que acabou de sair, vai para o novo.
  // Também é daqui que sai o foco da primeira abertura.
  useEffect(() => {
    if (zona.current === 'conteudo' && !menuAberto() && !saidaAberta()) {
      if (carga.fase !== 'carregando' || destino.tela) {
        foco.pedir(alvoConteudo());
      }
    }
  }, [
    alvoConteudo,
    carga.fase,
    destino,
    foco,
    menuAberto,
    saidaAberta,
    volta,
    busca,
    comResultados,
  ]);

  /** → na coluna leva ao cartão lembrado; sem isto, o foco cartesiano cairia nas abas. */
  const apontarPalco = useCallback(() => {
    const no = foco.no(alvoConteudo());
    palco.current?.setDestinations(no ? [no] : []);
  }, [foco, alvoConteudo]);

  // O conteúdo monta depois do esqueleto: o guia o segue quando ele entra e o larga quando sai.
  useEffect(() => {
    apontarPalco();
    return foco.ouvirNos((id) => {
      if (id === alvoConteudo()) {
        apontarPalco();
      }
    });
  }, [apontarPalco, foco, alvoConteudo]);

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
    (id: string) => entrarNoConteudo(memoria.esquecer(id)),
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
          if (memoria.esquecer(abaSel)) {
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
      abaSel,
      remontarLinhas,
      foco,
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
    if (saidaAberta()) {
      return;
    }
    // Com o menu de contexto aberto, ☰ o troca pela coluna.
    if (menuAberto()) {
      if (!okPreso.current) {
        fecharMenu(false);
        irParaColuna();
      }
      return;
    }
    if (zona.current === 'nav') {
      irParaPalco();
    } else {
      irParaColuna();
    }
  }, [saidaAberta, menuAberto, fecharMenu, irParaColuna, irParaPalco]);

  /** Leva o foco ao lugar dele: o alerta ou o menu, se aberto, ou a zona atual. */
  const recuperarFoco = useCallback(() => {
    if (saidaAberta()) {
      return foco.pedir(FOCO_CANCELAR);
    }
    if (menuAberto()) {
      // Com o OK apertado quem leva o foco ao menu é a soltura.
      return okPreso.current ? undefined : foco.pedir(focoDaAcao(ACAO_INICIAL));
    }
    switch (zona.current) {
      case 'nav':
        return foco.pedir(focoDoDestino(navVista));
      case 'abas':
        return foco.pedir(focoDaAba(abaVista));
      default:
        return foco.pedir(alvoConteudo());
    }
  }, [saidaAberta, menuAberto, foco, navVista, abaVista, alvoConteudo]);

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
      return () => {
        // Outra tela por cima (um deep link): o alerta não pode ficar na frente dela.
        limparSaida();
        foco.cancelar();
      };
    }, [foco, limparSaida]),
  );

  /** Reforço do `hasTVPreferredFocus`: o Vega ignora sem avisar um foco pedido cedo demais. */
  const focarCancelar = useCallback(() => foco.pedir(FOCO_CANCELAR), [foco]);

  /** Fecha o alerta de saída e devolve o foco a quem o tinha. */
  const cancelarSaida = useCallback(() => {
    if (!saidaAberta()) {
      return;
    }
    const origem = limparSaida();
    if (origem !== null && foco.no(origem)) {
      foco.pedir(origem);
    } else {
      recuperarRef.current();
    }
  }, [saidaAberta, limparSaida, foco]);

  // Sair: o app vai para segundo plano; se não der para pedir, encerra.
  const componente = useComponentInstance();
  const aposFechar = useTemporizador();
  const confirmarSaida = useCallback(() => {
    if (!saidaAberta()) {
      return;
    }
    // O foco volta antes: quem reabrir o app o encontra no lugar.
    cancelarSaida();
    // Um instante depois, com o `Modal` já fora da tela.
    aposFechar.agendar(() => {
      if (!FocoNativo.paraSegundoPlano(componente.id)) {
        BackHandler.exitApp();
      }
    }, duracao.trocaFoco);
  }, [saidaAberta, cancelarSaida, aposFechar, componente]);

  // Voltar: fecha o menu, depois a coluna. Com tudo fechado, pergunta antes de sair. Com o
  // alerta aberto, o Voltar chega pelo `onRequestClose` do `Modal`; o caso aqui é só garantia.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (saidaAberta()) {
          cancelarSaida();
          return true;
        }
        if (menuAberto()) {
          fecharMenu();
          return true;
        }
        if (zona.current === 'nav') {
          irParaPalco();
          return true;
        }
        // Resultados da Busca: volta ao teclado, com o texto como estava.
        if (comResultados) {
          focoBusca.current = focoDaTecla(TECLA_PESQUISAR);
          setComResultados(false);
          return true;
        }
        // Nas opções de um ajuste: volta para ele.
        if (destino.tela?.ajustes && memoriaAjustes.naOpcao) {
          foco.pedir(alvoConteudo());
          return true;
        }
        abrirSaida();
        return true;
      });
      return () => sub.remove();
    }, [
      menuAberto,
      fecharMenu,
      irParaPalco,
      destino,
      memoriaAjustes,
      foco,
      alvoConteudo,
      comResultados,
      saidaAberta,
      cancelarSaida,
      abrirSaida,
    ]),
  );

  const aoFocarCartao = useCallback(
    (item: CartaoVisao, linha: number, linhaId: string, coluna: number) => {
      if (menuAberto() || saidaAberta()) {
        // O menu ou o alerta está por cima: o foco não pode andar pelos cartões atrás dele.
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
    [menuAberto, saidaAberta, aplicarPendente, memoria, antecipar],
  );

  const aoFocarDestino = useCallback(() => {
    zona.current = 'conteudo';
    aplicarPendente();
  }, [aplicarPendente]);

  const aoFocarResultado = useCallback(
    (item: CartaoVisao) => {
      focoBusca.current = focoDoCartao(item.id);
      aoFocarDestino();
    },
    [aoFocarDestino],
  );

  /** OK num resultado; um segundo OK durante a troca não abre a matéria duas vezes. */
  const abrirResultado = useCallback(
    (item: CartaoVisao) => {
      if (navigation.isFocused()) {
        abrirMateria(item);
      }
    },
    [navigation, abrirMateria],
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
      if (i !== NAV_BUSCA) {
        setBusca(null);
        setComResultados(false);
        focoBusca.current = undefined;
      }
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
        acoes={acoesCartao}
        onFocar={aoFocarCartao}
      />
    ),
    [colunaInicial, acoesCartao, aoFocarCartao],
  );

  const adaptadorLinhas = useMemo(() => criarAdaptador(linhas), [linhas]);

  return (
    <ContextoFoco.Provider value={foco}>
      <View style={estilos.raiz}>
        <Animated.View
          style={[estilos.palco, {transform: [{translateX: empurra}]}]}>
          <TVFocusGuideView ref={palco} autoFocus style={estilos.guia}>
            {!palcoPronto ? null : destino.tela?.ajustes ? (
              <TelaAjustes
                key={destino.id}
                titulo={destino.tela.titulo}
                ajustes={destino.tela.ajustes}
                memoria={memoriaAjustes}
                onFocar={aoFocarDestino}
              />
            ) : destino.tela?.teclado ? (
              <TelaBusca
                key={destino.id}
                saidas={SAIDAS_BUSCA}
                onAviso={avisar}
                onFocar={aoFocarDestino}
                busca={busca}
                comResultados={comResultados}
                onPesquisar={pesquisar}
                onFocarResultado={aoFocarResultado}
                onAbrir={abrirResultado}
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
                <View style={estilos.linhas}>
                  {carga.fase === 'erro' && (
                    <Erro motivo={carga.motivo} onTentar={carregar} />
                  )}
                  {carga.fase === 'pronta' && abaPronta && (
                    <ContextoMenu.Provider value={itemMenu !== null}>
                      <Linhas
                        key={`${abaSel}:${volta}`}
                        uniqueId={`linhas-${abaSel}`}
                        dataAdapter={adaptadorLinhas}
                        renderItem={renderLinha}
                        inicial={memoria.posicao(abaSel)?.linha ?? 0}
                      />
                    </ContextoMenu.Provider>
                  )}
                  {/* Troca de aba, ou volta ao começo das linhas. */}
                  {carga.fase === 'pronta' && (
                    <Cobertura chave={`${abaSel}:${volta}`} pronto={abaPronta}>
                      <EsqueletoLinhas />
                    </Cobertura>
                  )}
                </View>
                {/* Depois das linhas: o cabeçalho opaco cobre os cartões que rolam para cima. Dentro do guia do palco (o ↓ alcança os cartões), mas fixo na tela: cancela o empurrão. */}
                <Animated.View
                  pointerEvents="box-none"
                  style={[
                    estilos.cabecalho,
                    {transform: [{translateX: recua}]},
                  ]}>
                  {carga.fase === 'pronta' && (
                    <Abas
                      itens={carga.abas}
                      selecionada={abaVista}
                      onSelecionar={escolherAba}
                      onFocar={aoFocarAba}
                      onEntrar={entrarNaAba}
                      coluna={colunaAberta}
                    />
                  )}
                </Animated.View>
              </>
            )}
          </TVFocusGuideView>
        </Animated.View>

        {/* Troca de item da coluna, ou primeira carga. Depois do palco, e não dentro dele: o cabeçalho das abas (com transform) é desenhado por cima de irmãos anteriores. */}
        <Cobertura chave={`${destino.id}:${carga.fase}`} pronto={palcoPronto}>
          <Animated.View
            style={[estilos.palco, {transform: [{translateX: empurra}]}]}>
            <View style={estilos.guia}>
              <EsqueletoDestino
                forma={navPronta ? formaDe(NAV[navVista].tela) : 'inicio'}
              />
            </View>
          </Animated.View>
        </Cobertura>

        {/* A coluna vem depois do palco e do cabeçalho: aberta, fica por cima de tudo. */}
        <ColunaNavegacao
          guiaRef={guiaColuna}
          ativo={navVista}
          aberta={colunaAberta}
          comTitulo={destino.tela !== undefined}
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
        <Recado texto={recado} />
        <DialogoAlerta
          visivel={saidaVisivel}
          titulo="Sair do Read on TV?"
          mensagem="Para continuar vendo as notícias, escolha Cancelar."
          confirmar="Sair"
          onConfirmar={confirmarSaida}
          onCancelar={cancelarSaida}
          onAberto={focarCancelar}
        />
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
