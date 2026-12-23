import React, {useCallback, useMemo, useRef} from 'react';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import type {CarouselRenderInfo} from '@amazon-devices/vega-carousel';
import type {AcoesCartao} from '../Cartao';
import {Cobertura} from '../Cobertura';
import {Linhas} from '../Linhas';
import {Trilho} from '../Trilho';
import {estilos} from './estilos';
import {criarAdaptador} from '../../app/adaptador';
import {montarLinhas, paraCartao} from '../../domain/materias';
import {MemoriaPosicao} from '../../domain/memoria';
import type {CartaoVisao, Linha, Materia} from '../../domain/tipos';

const LISTA = 'busca';

interface Props {
  materias: readonly Materia[];
  onAbrir: (item: CartaoVisao) => void;
  onFocar: (item: CartaoVisao) => void;
}

/**
 * As matérias achadas, numa camada opaca por cima do teclado e do histórico: só o título fica à
 * vista. A Busca continua montada por baixo, e o Voltar (do Início) só tira a camada. O guia
 * prende ↑, ↓ e →, para o foco não ir às teclas cobertas; o ← sai para a coluna.
 */
export function Resultados({materias, onAbrir, onFocar}: Props) {
  const dados = useMemo(() => {
    const agora = Date.now();
    return criarAdaptador(
      montarLinhas(
        materias.map((m) => paraCartao(m, true, agora)),
        LISTA,
      ),
    );
  }, [materias]);
  const memoria = useRef(new MemoriaPosicao()).current;

  const acoes = useMemo<AcoesCartao>(
    // Sem menu de contexto aqui.
    () => ({abrir: onAbrir, segurar: () => {}}),
    [onAbrir],
  );
  const aoFocar = useCallback(
    (item: CartaoVisao, linha: number, linhaId: string, coluna: number) => {
      memoria.guardar(LISTA, linha, linhaId, coluna, item.id);
      onFocar(item);
    },
    [memoria, onFocar],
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
        acoes={acoes}
        onFocar={aoFocar}
      />
    ),
    [colunaInicial, acoes, aoFocar],
  );

  return (
    <TVFocusGuideView
      trapFocusUp
      trapFocusDown
      trapFocusRight
      style={estilos.resultados}>
      <Linhas
        uniqueId="busca-resultados"
        dataAdapter={dados}
        renderItem={renderLinha}
        inicial={0}
      />
      <Cobertura chave={LISTA} pronto>
        {null}
      </Cobertura>
    </TVFocusGuideView>
  );
}
