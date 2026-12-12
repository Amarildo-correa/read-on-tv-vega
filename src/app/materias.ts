import {useCallback, useEffect, useState} from 'react';
import {mensagemDeErro} from '../domain/erro';
import {materiasPorAba} from '../domain/materias';
import type {Materia} from '../domain/tipos';
import {carregarMaterias} from '../services/agenciaBrasil';

export type Carga =
  | {fase: 'carregando'}
  | {fase: 'erro'; motivo: string}
  | {fase: 'pronta'; porAba: Record<string, Materia[]>};

/** Matérias separadas por aba; `carregar` tenta de novo depois de um erro. */
export function useMaterias() {
  const [carga, setCarga] = useState<Carga>({fase: 'carregando'});

  const carregar = useCallback(() => {
    setCarga({fase: 'carregando'});
    carregarMaterias().then(
      (todas) => setCarga({fase: 'pronta', porAba: materiasPorAba(todas)}),
      (e: unknown) => setCarga({fase: 'erro', motivo: mensagemDeErro(e)}),
    );
  }, []);

  useEffect(carregar, [carregar]);

  return {carga, carregar};
}
