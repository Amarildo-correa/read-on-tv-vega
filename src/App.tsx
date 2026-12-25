import React, {useEffect, useRef, useState} from 'react';
import {
  useHideSplashScreenCallback,
  usePreventHideSplashScreen,
} from '@amazon-devices/react-native-kepler';
import {enableFreeze, enableScreens} from '@amazon-devices/react-native-screens';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@amazon-devices/react-navigation__native';
import {createStackNavigator} from '@amazon-devices/react-navigation__stack';
import {useLimparFotos} from './app/cacheFotos';
import {useFontes} from './app/fontes';
import {useLancador} from './app/lancador';
import {useDeepLinks} from './app/link';
import {useNotificacoes} from './app/notificacoes';
import {usePedidos} from './app/pedidos';
import {useVoz} from './app/voz';
import {Inicio} from './screens/Inicio';
import {Materia} from './screens/Materia';
import {cor, duracao} from './theme/tokens';

enableScreens();
enableFreeze();

export type PilhaRaiz = {
  Inicio: undefined;
  Materia: {id: string};
};

const Pilha = createStackNavigator<PilhaRaiz>();
const navegacao = createNavigationContainerRef<PilhaRaiz>();

/**
 * Navegação entre telas: pilha do Vega (`@amazon-devices/react-navigation__stack`). O Início
 * fica montado quando a Matéria abre. A pilha não restaura o foco: quem o devolve ao cartão
 * é o próprio Início.
 */
export const App = () => {
  useVoz();
  useLimparFotos();
  useNotificacoes();
  useLancador();
  const abrirLink = useDeepLinks(navegacao);
  const atenderPedidos = usePedidos(navegacao);
  const aoNavegacaoPronta = () => {
    abrirLink();
    atenderPedidos();
  };
  const fontesProntas = useFontes();
  // Sem segurar a splash nativa, o Vega a esconde no 1º quadro do app, antes de a imagem
  // aparecer. O app carrega por baixo enquanto ela está na tela.
  usePreventHideSplashScreen();
  // Guardado na ref para o efeito rodar só na montagem: esconder duas vezes gera erro no log.
  const esconderAbertura = useRef(useHideSplashScreenCallback()).current;

  const [tempoMinimo, setTempoMinimo] = useState(false);

  useEffect(() => {
    const espera = setTimeout(() => setTempoMinimo(true), duracao.abertura);
    return () => clearTimeout(espera);
  }, []);

  // Sai depois do tempo mínimo e com o app já desenhado, o que espera as fontes.
  useEffect(() => {
    if (tempoMinimo && fontesProntas) {
      esconderAbertura();
    }
  }, [tempoMinimo, fontesProntas, esconderAbertura]);

  if (!fontesProntas) {
    return null;
  }

  return (
  <NavigationContainer ref={navegacao} onReady={aoNavegacaoPronta}>
    <Pilha.Navigator
      initialRouteName="Inicio"
      screenOptions={{
        headerShown: false,
        // Sem transição da pilha: a tela nova abre com o esqueleto dela (`Cobertura`).
        animation: 'none',
        cardStyle: {backgroundColor: cor.fundo},
      }}>
      <Pilha.Screen name="Inicio" component={Inicio} />
      <Pilha.Screen name="Materia" component={Materia} />
    </Pilha.Navigator>
  </NavigationContainer>
  );
};
