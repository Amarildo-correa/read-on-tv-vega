import React from 'react';
import {enableFreeze, enableScreens} from '@amazon-devices/react-native-screens';
import {NavigationContainer} from '@amazon-devices/react-navigation__native';
import {createStackNavigator} from '@amazon-devices/react-navigation__stack';
import {Inicio} from './screens/Inicio';
import {Materia} from './screens/Materia';
import {cor} from './theme/tokens';

enableScreens();
enableFreeze();

export type PilhaRaiz = {
  Inicio: undefined;
  Materia: {id: string};
};

const Pilha = createStackNavigator<PilhaRaiz>();

/**
 * Navegação entre telas: pilha do Vega (`@amazon-devices/react-navigation__stack`). O Início
 * fica montado quando a Matéria abre. A pilha não restaura o foco: quem o devolve ao cartão
 * é o próprio Início.
 */
export const App = () => (
  <NavigationContainer>
    <Pilha.Navigator
      initialRouteName="Inicio"
      screenOptions={{
        headerShown: false,
        // Troca seca: a transição padrão desloca a tela inteira, e o foco é pedido no meio dela.
        animation: 'none',
        cardStyle: {backgroundColor: cor.fundo},
      }}>
      <Pilha.Screen name="Inicio" component={Inicio} />
      <Pilha.Screen name="Materia" component={Materia} />
    </Pilha.Navigator>
  </NavigationContainer>
);
