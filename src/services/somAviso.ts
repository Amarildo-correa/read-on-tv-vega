/**
 * Toque de notificação: o toast do Fire TV não tem som, então o app toca o seu, pelo módulo
 * `foco-nativo`. Usa `get`, e não o import do pacote, para a tarefa sem tela mostrar o aviso
 * mesmo sem o módulo de sons.
 */
import {TurboModuleRegistry} from '@amazon-devices/keplerscript-turbomodule-api';
import type {FocoNativo} from '@amazon-devices/foco-nativo/dist/FocoNativo';

/** A tarefa fecha o processo ao terminar: segura até o toque (1,15 s) acabar. */
const DURACAO_TOQUE = 1500;

/** Toca o aviso; uma falha aqui só deixa a notificação muda. */
export async function tocarAviso(): Promise<void> {
  try {
    const modulo = TurboModuleRegistry.get<FocoNativo>('FocoNativo');
    if (!modulo) {
      return;
    }
    modulo.tocar('aviso');
    await new Promise<void>((fim) => setTimeout(() => fim(), DURACAO_TOQUE));
  } catch (e) {
    console.error('[adm] sem som: ' + String(e));
  }
}
