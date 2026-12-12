import React from 'react';
import Svg, {Path} from '@amazon-devices/react-native-svg';
import {cor} from '../theme/tokens';

interface Props {
  tamanho: number;
}

/** Marca do app (a TV com antenas), a mesma de `base/public/icons/marca.svg` (grade 40×40). */
export function Marca({tamanho}: Props) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 40 40">
      <Path
        d="M11 9L8 3M21 9L24 3"
        fill="none"
        stroke={cor.roxo}
        strokeWidth={3}
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <Path d="M2 12L8 6H38L32 12Z" fill={cor.roxo} fillOpacity={0.8} />
      <Path d="M32 12L38 6V28L32 34Z" fill={cor.roxo} fillOpacity={0.5} />
      <Path d="M2 12H32V34H2ZM5 34h4v4H5zM25 34h4v4h-4z" fill={cor.roxo} />
    </Svg>
  );
}
