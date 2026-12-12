import {useCallback} from 'react';
import {duracao} from '../theme/tokens';
import {useTemporizador} from './temporizador';

/**
 * Segura a ação do OK por `duracao.confirmar`, para o encolher e voltar aparecer antes de a
 * tela mudar. Um segundo OK nesse intervalo reinicia a espera: a ação roda uma vez só.
 */
export function useConfirmacao() {
  const espera = useTemporizador();
  return useCallback(
    (acao: () => void) => espera.agendar(acao, duracao.confirmar),
    [espera],
  );
}
