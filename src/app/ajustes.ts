import {useCallback, useMemo, useRef, useState} from 'react';
import {ajustesDe, valorDe, type Escolhas} from '../domain/ajustes';
import type {Ajuste, SecaoAjustes} from '../domain/tipos';
import {duracao} from '../theme/tokens';

/**
 * Estado de Configurações: os valores (só nesta sessão), o painel de opções e o item em que o
 * foco estava. Fica no Início, que sobrevive à troca de destino. As funções são estáveis e
 * leem o valor atual, sem esperar o próximo render.
 */
export function useAjustes() {
  const [escolhas, setEscolhas] = useState<Escolhas>({});
  const [painel, setPainel] = useState<Ajuste | null>(null);
  // Dura até o fim da animação de saída.
  const [desenhado, setDesenhado] = useState<Ajuste | null>(null);
  const aberto = useRef<Ajuste | null>(null);
  const atuais = useRef(escolhas);
  atuais.current = escolhas;
  const ultimo = useRef<string | null>(null);
  /** Quando o foco chegou a ele. */
  const chegouEm = useRef(0);

  const guardar = useCallback((id: string, valor: string) => {
    atuais.current = {...atuais.current, [id]: valor};
    setEscolhas(atuais.current);
  }, []);

  /** OK num item: abre o painel de opções dele. */
  const abrir = useCallback((ajuste: Ajuste) => {
    aberto.current = ajuste;
    setPainel(ajuste);
    setDesenhado(ajuste);
  }, []);

  const fechar = useCallback(() => {
    aberto.current = null;
    setPainel(null);
  }, []);

  const saiu = useCallback(() => {
    if (!aberto.current) {
      setDesenhado(null);
    }
  }, []);

  /** O ajuste do painel aberto e a opção que vale nele, ou null. */
  const noPainel = useCallback(
    () =>
      aberto.current && {
        ajuste: aberto.current.id,
        opcao: valorDe(aberto.current, atuais.current),
      },
    [],
  );

  const lembrar = useCallback((id: string) => {
    ultimo.current = id;
    chegouEm.current = Date.now();
  }, []);

  /**
   * Abre o painel do item focado pelo →, se o foco já estava nele quando a tecla foi
   * apertada: o → que traz o foco da coluna não abre. A folga cobre a ordem em que os eventos
   * de foco e de tecla chegam.
   */
  const abrirPelaDireita = useCallback(
    (secoes: SecaoAjustes[], apertadaEm: number) => {
      const ajuste = ajustesDe(secoes).find((a) => a.id === ultimo.current);
      if (ajuste && apertadaEm - chegouEm.current >= duracao.trocaFoco) {
        abrir(ajuste);
      }
    },
    [abrir],
  );

  /** Por onde o foco volta à tela: o último item focado, ou o primeiro. */
  const itemLembrado = useCallback((secoes: SecaoAjustes[]) => {
    const todos = ajustesDe(secoes);
    return (todos.find((a) => a.id === ultimo.current) ?? todos[0]).id;
  }, []);

  return useMemo(
    () => ({
      escolhas,
      painel,
      desenhado,
      abrir,
      abrirPelaDireita,
      guardar,
      fechar,
      saiu,
      noPainel,
      lembrar,
      itemLembrado,
    }),
    [
      escolhas,
      painel,
      desenhado,
      abrir,
      abrirPelaDireita,
      guardar,
      fechar,
      saiu,
      noPainel,
      lembrar,
      itemLembrado,
    ],
  );
}
