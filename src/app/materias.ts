import {useCallback, useEffect, useState} from 'react';
import {ABAS} from '../domain/catalogo';
import {mensagemDeErro} from '../domain/erro';
import {materiasPorAba} from '../domain/materias';
import type {Aba, Materia} from '../domain/tipos';
import {carregarMaterias} from '../services/agenciaBrasil';

export type Carga =
  | {fase: 'carregando'}
  | {fase: 'erro'; motivo: string}
  | {fase: 'pronta'; abas: Aba[]; porAba: Record<string, Materia[]>};

/**
 * As abas e as matérias de cada uma. As abas chegam com a carga, e as telas só as leem daqui:
 * quando vierem da API, muda só este arquivo. `carregar` tenta de novo depois de um erro.
 */
export function useMaterias() {
  const [carga, setCarga] = useState<Carga>({fase: 'carregando'});

  const carregar = useCallback(() => {
    setCarga({fase: 'carregando'});
    carregarMaterias().then(
      (todas) =>
        setCarga({
          fase: 'pronta',
          abas: ABAS,
          porAba: materiasPorAba(todas),
        }),
      (e: unknown) => setCarga({fase: 'erro', motivo: mensagemDeErro(e)}),
    );
  }, []);

  useEffect(carregar, [carregar]);

  return {carga, carregar};
}
