import React from 'react';
import Svg, {Circle, G, Path} from '@amazon-devices/react-native-svg';
import type {NomeIcone} from '../domain/tipos';

/**
 * Ícones do app (contorno de 3 px numa grade de 24, com folga de 2 em cada lado). Cada ícone
 * é uma lista de formas; o preenchimento "sólido" é o mesmo traçado com a forma preenchida.
 */
type Forma =
  | {tipo: 'path'; d: string; escala?: number}
  | {tipo: 'circle'; cx: number; cy: number; r: number};

const GRADE = '-2 -2 28 28';

const FORMAS: Record<NomeIcone, {formas: Forma[]; contorno?: number; sempreContorno?: boolean}> = {
  inicio: {formas: [{tipo: 'path', d: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z'}]},
  busca: {
    formas: [
      {tipo: 'circle', cx: 11, cy: 11, r: 7},
      {tipo: 'path', d: 'M16.5 16.5 21 21'},
    ],
  },
  inscricoes: {
    formas: [
      {
        tipo: 'path',
        d: 'M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z',
      },
    ],
  },
  biblioteca: {formas: [{tipo: 'path', d: 'M6 3h12v18l-6-4.5L6 21z'}]},
  tempo: {
    formas: [{tipo: 'path', d: 'M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z'}],
  },
  configuracoes: {
    sempreContorno: true,
    formas: [
      {tipo: 'circle', cx: 12, cy: 12, r: 3},
      {
        tipo: 'path',
        d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
      },
    ],
  },
  conta: {
    formas: [
      {tipo: 'circle', cx: 12, cy: 8, r: 4},
      {tipo: 'path', d: 'M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7'},
    ],
  },
  ler: {
    formas: [
      {
        tipo: 'path',
        d: 'M2 5c3.3-1.4 6.7-1.1 10 1.2 3.3-2.3 6.7-2.6 10-1.2v14c-3.3-1.4-6.7-1.1-10 1.2-3.3-2.3-6.7-2.6-10-1.2zM12 6.2v14',
      },
    ],
  },
  ocultar: {
    sempreContorno: true,
    formas: [
      {
        tipo: 'path',
        d: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z',
      },
      {tipo: 'circle', cx: 12, cy: 12, r: 3},
      {tipo: 'path', d: 'M4 4l16 16'},
    ],
  },
  voltar: {
    sempreContorno: true,
    formas: [{tipo: 'path', d: 'M20 12H4M11 5l-7 7 7 7'}],
  },
  topo: {
    sempreContorno: true,
    formas: [{tipo: 'path', d: 'M12 20V4M5 11l7-7 7 7'}],
  },
  fechar: {
    sempreContorno: true,
    formas: [{tipo: 'path', d: 'M5 5l14 14M19 5 5 19'}],
  },
  som: {
    sempreContorno: true,
    formas: [
      {
        tipo: 'path',
        d: 'M3 9v6h4l5 4V5L7 9zM16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13',
      },
    ],
  },
  animacoes: {
    sempreContorno: true,
    formas: [
      {tipo: 'path', d: 'M2 7h5M2 12h3M2 17h5'},
      {tipo: 'circle', cx: 16, cy: 12, r: 6},
    ],
  },
  tema: {
    sempreContorno: true,
    formas: [{tipo: 'path', d: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z'}],
  },
  texto: {
    sempreContorno: true,
    formas: [
      {tipo: 'path', d: 'M2 19 8 5l6 14M4.5 14h7M15 19l3.5-9 3.5 9M16.5 16h4'},
    ],
  },
  avancar: {
    sempreContorno: true,
    formas: [{tipo: 'path', d: 'M9 5l7 7-7 7'}],
  },
  check: {
    sempreContorno: true,
    formas: [{tipo: 'path', d: 'M3 12.5 9 18.5 21 6'}],
  },
};

interface Props {
  nome: NomeIcone;
  tamanho: number;
  cor: string;
  /** Versão preenchida (item ativo). Ícones sem versão sólida mantêm o contorno. */
  solido?: boolean;
}

export function Icone({nome, tamanho, cor, solido = false}: Props) {
  const def = FORMAS[nome];
  const preencher = solido && !def.sempreContorno;
  const fill = preencher ? cor : 'none';
  return (
    <Svg width={tamanho} height={tamanho} viewBox={GRADE}>
      <G
        fill={fill}
        stroke={cor}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round">
        {def.formas.map((f, i) =>
          f.tipo === 'path' ? (
            <Path key={i} d={f.d} />
          ) : (
            <Circle key={i} cx={f.cx} cy={f.cy} r={f.r} />
          ),
        )}
      </G>
    </Svg>
  );
}
