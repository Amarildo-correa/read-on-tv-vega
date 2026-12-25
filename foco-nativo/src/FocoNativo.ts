import type {KeplerTurboModule} from '@amazon-devices/keplerscript-turbomodule-api';
import {TurboModuleRegistry} from '@amazon-devices/keplerscript-turbomodule-api';

export type Som = 'direcional' | 'ok' | 'voltar' | 'menu' | 'borda' | 'aviso';

export interface FocoNativo extends KeplerTurboModule {
  /**
   * Passa a tocar os sons e a acompanhar o foco da view focável: chegada do foco, OK, Menu e
   * Voltar, sem passar pelo JS. Com foco aparece a view `focoTag`; sem foco, a `repousoTag`.
   * Toma o lugar do `onFocus`/`onBlur` do React: cada mudança de foco vira o evento
   * `FocoNativo` do `DeviceEventEmitter`, com o tag (negativo ao perder).
   */
  ligar: (tag: number, focoTag: number, repousoTag: number) => void;
  /** 0: o desenho segue o foco; 1: sempre repouso; 2: sempre foco. */
  forcar: (tag: number, modo: number) => void;
  desligar: (tag: number) => void;
  /** Para os sons que só o JS sabe quando tocar (borda e aviso de notificação). */
  tocar: (som: Som) => void;
  /** Por `ms`, a chegada do foco não soa (o app é que o está levando). */
  silenciar: (ms: number) => void;
  /**
   * Pede ao sistema para mandar o app para segundo plano (`requestBack`), sem encerrá-lo.
   * Recebe o `id` de `useComponentInstance()`. false: não deu para pedir.
   */
  paraSegundoPlano: (idInstancia: string) => boolean;
  /** Apaga do armazenamento as fotos que o `Image` baixou. As que estão na memória ficam. */
  limparCacheDeFotos: () => void;
  /** Registra a fonte já guardada nos dados do app. false: não há o arquivo, ou falhou. */
  registrarFonte: (nome: string) => boolean;
  /** Guarda o TTF (em base64) nos dados do app e o registra com o nome `nome`. */
  guardarFonte: (nome: string, base64: string) => boolean;
}

export default TurboModuleRegistry.getEnforcing<FocoNativo>('FocoNativo');
