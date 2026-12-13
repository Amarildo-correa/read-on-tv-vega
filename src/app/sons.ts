/**
 * Sons de navegação do sistema que o app precisa pedir. Os do direcional e do OK quem toca é o
 * próprio Vega, por causa dos serviços `com.amazon.audio.*` do manifest: não repita aqui.
 */
// A regra pede `audio.privilege.settings.control`, que no SDK só ligar e desligar os sons exigem.
// eslint-disable-next-line @amazon-devices/kepler/api-privileges-check
import {
  AudioManager,
  AudioSystemSound,
} from '@amazon-devices/keplerscript-audio-lib';

export type Som = 'borda' | 'voltar' | 'menu';

const SONS: Record<Som, AudioSystemSound> = {
  borda: AudioSystemSound.ERROR,
  voltar: AudioSystemSound.BACK_BUTTON,
  menu: AudioSystemSound.MENU_BUTTON,
};

/** O Vega entrega cada evento duas vezes, e as duas telas montadas o recebem. */
const DEDUPE_MS = 120;

const ultimo: Partial<Record<Som, number>> = {};

/** Vale enquanto o app estiver aberto; até a leitura, ou se ela falhar, o som é pedido. */
let ligados: Promise<boolean> = Promise.resolve(true);

/** Chamada na abertura do app. */
export function lerAjusteDeSons() {
  ligados = AudioManager.areSystemSoundsEnabledAsync().catch(() => true);
}

export function tocar(som: Som) {
  const agora = Date.now();
  if (agora - (ultimo[som] ?? 0) < DEDUPE_MS) {
    return;
  }
  ultimo[som] = agora;
  ligados
    .then((sim) =>
      sim ? AudioManager.playSystemSoundAsync(SONS[som]) : undefined,
    )
    // Sem som a navegação segue igual: a falha não tem o que tratar.
    .catch(() => {});
}
