import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@amazon-devices/react-navigation__native';
import type {StackScreenProps} from '@amazon-devices/react-navigation__stack';
import {BotaoFoco} from '../components/BotaoFoco';
import {Cobertura} from '../components/Cobertura';
import {EsqueletoMateria} from '../components/Esqueletos';
import {ContextoFoco, useControleFoco} from '../app/foco';
import {useTeclasRemoto} from '../app/teclas';
import {mensagemDeErro} from '../domain/erro';
import {buscarMateria} from '../services/agenciaBrasil';
import {cor, fonte, geo, tipo} from '../theme/tokens';
import type {PilhaRaiz} from '../App';

type Props = StackScreenProps<PilhaRaiz, 'Materia'>;

const FOCO_VOLTAR = 'voltar';

type Estado =
  | {fase: 'carregando'}
  | {fase: 'pronta'; titulo: string}
  | {fase: 'ausente'}
  | {fase: 'erro'; motivo: string};

/**
 * Matéria (rota `Materia`, `id` = número do guid). Por ora mostra só o título e o botão
 * Voltar, que fica sempre com o foco. Voltar (botão ou tecla) volta ao Início, que o
 * navegador mantém montado e que devolve o foco ao mesmo cartão.
 */
export function Materia({route, navigation}: Props) {
  const [estado, setEstado] = useState<Estado>({fase: 'carregando'});

  useEffect(() => {
    let ativo = true;
    buscarMateria(route.params.id).then(
      (m) => {
        if (ativo) {
          setEstado(m ? {fase: 'pronta', titulo: m.titulo} : {fase: 'ausente'});
        }
      },
      (e: unknown) => {
        if (ativo) {
          setEstado({fase: 'erro', motivo: mensagemDeErro(e)});
        }
      },
    );
    return () => {
      ativo = false;
    };
  }, [route.params.id]);

  const foco = useControleFoco();
  const carregada = estado.fase !== 'carregando';

  // `hasTVPreferredFocus` só vale na montagem e pode cair no meio da transição.
  useFocusEffect(
    useCallback(() => {
      if (carregada) {
        foco.pedir(FOCO_VOLTAR);
      }
      return () => foco.cancelar();
    }, [foco, carregada]),
  );

  useTeclasRemoto({
    telaAtiva: () => navigation.isFocused(),
    aoNavegar: () => {
      if (carregada) {
        foco.conferir(() => foco.pedir(FOCO_VOLTAR));
      }
    },
  });

  const voltar = useCallback(() => {
    // Um segundo OK durante a saída não pode trocar o Início já montado por um novo.
    if (!navigation.isFocused()) {
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('Inicio');
    }
  }, [navigation]);

  const pronta = estado.fase === 'pronta';
  const texto =
    estado.fase === 'pronta'
      ? estado.titulo
      : estado.fase === 'ausente'
      ? 'Esta matéria não está mais na lista da Agência Brasil.'
      : estado.fase === 'erro'
      ? `Não foi possível carregar a Agência Brasil (${estado.motivo}).`
      : '';

  return (
    <ContextoFoco.Provider value={foco}>
      <View style={estilos.raiz}>
        {carregada && (
          <>
            <View style={estilos.voltar}>
              <BotaoFoco
                icone="voltar"
                rotulo="Voltar"
                hasTVPreferredFocus
                foco={FOCO_VOLTAR}
                onPress={voltar}
                testID="voltar"
              />
            </View>
            <Text
              style={[estilos.texto, pronta ? estilos.titulo : estilos.aviso]}
              numberOfLines={6}>
              {texto}
            </Text>
          </>
        )}
        <Cobertura chave={route.params.id} pronto={carregada}>
          <EsqueletoMateria />
        </Cobertura>
      </View>
    </ContextoFoco.Provider>
  );
}

const estilos = StyleSheet.create({
  raiz: {flex: 1, backgroundColor: cor.fundo},
  voltar: {
    position: 'absolute',
    left: geo.focoX - geo.navItem.padding,
    top: geo.margemY - geo.navItem.vao,
  },
  texto: {
    position: 'absolute',
    left: geo.focoX,
    top: geo.focoY,
    width: geo.tela.w - geo.focoX - geo.margemX * 2,
    includeFontPadding: false,
  },
  titulo: {...tipo.materia, fontFamily: fonte.negrito, color: cor.tinta},
  aviso: {...tipo.erro, fontFamily: fonte.media, color: cor.suave},
});
