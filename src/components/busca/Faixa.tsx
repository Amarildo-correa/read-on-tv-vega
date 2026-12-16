import React, {memo, useMemo} from 'react';
import {TVFocusGuideView} from '@amazon-devices/react-native-kepler';
import {Tecla} from './Tecla';
import {estilos} from './estilos';
import {useLido, type Valor} from '../../app/entrada';
import type {Ativa} from '../../app/buscaFoco';
import {
  CASAS_FAIXA,
  celulas,
  teclaVariante,
  VARIANTES,
  type Tecla as TeclaDados,
} from '../../domain/busca';
import {geo} from '../../theme/tokens';

interface Props {
  faixa: Valor<Ativa | null>;
  onTecla: (tecla: TeclaDados) => void;
  onFocar: (tecla: TeclaDados) => void;
  onSair: () => void;
}

const SEM_VARIANTES: string[] = [];
const CASAS = Array.from({length: CASAS_FAIXA}, (_, i) => i);

/**
 * As variantes acentuadas da letra em foco, numa faixa sobre ela (como no YouTube): ↑ entra,
 * ←/→ andam, o OK digita. O guia prende o foco nela; as saídas são da navegação por código
 * (`destinoDe`), porque a faixa cobre teclas da linha de cima e o foco por geometria saltava
 * para elas. As casas ficam sempre montadas (montar à vista mostraria as duas camadas por um
 * instante); as que não servem à letra não ocupam lugar nem recebem foco, e a faixa some sem
 * a letra.
 */
export const Faixa = memo(function FaixaBusca({
  faixa,
  onTecla,
  onFocar,
  onSair,
}: Props) {
  const ativa = useLido(faixa);
  const variantes = ativa ? VARIANTES[ativa.letra] ?? [] : SEM_VARIANTES;
  const id = ativa?.id;
  // A faixa nasce na posição da letra de origem (as variantes só existem no modo de letras).
  const origem = useMemo(
    () => (id ? celulas('letras').find((c) => c.id === id) : undefined),
    [id],
  );
  return (
    <TVFocusGuideView
      trapFocusUp
      trapFocusDown
      trapFocusLeft
      trapFocusRight
      pointerEvents={ativa ? 'auto' : 'none'}
      style={[
        estilos.faixa,
        {
          left: (origem?.x ?? 0) * geo.busca.tecla.w,
          top: ((origem?.linha ?? 1) - 1) * geo.busca.tecla.h,
          width: variantes.length * geo.busca.tecla.w,
          opacity: ativa ? 1 : 0,
        },
      ]}>
      {CASAS.map((i) => (
        <Tecla
          key={i}
          tecla={teclaVariante(i, variantes[i])}
          onTecla={onTecla}
          onFocar={onFocar}
          onSair={onSair}
          desativada={i >= variantes.length}
        />
      ))}
    </TVFocusGuideView>
  );
});
