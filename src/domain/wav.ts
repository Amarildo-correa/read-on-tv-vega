/** Áudio da gravação de voz em arquivo: WAV, e em base64 porque o Vega só grava texto. Puro. */

const CABECALHO = 44;

/** Junta blocos de PCM 16 bits mono num WAV. */
export function emWav(blocos: ArrayBuffer[], taxa: number): Uint8Array {
  const tamanho = blocos.reduce((t, b) => t + b.byteLength, 0);
  const wav = new Uint8Array(CABECALHO + tamanho);
  const v = new DataView(wav.buffer);
  const texto = (onde: number, s: string) =>
    [...s].forEach((c, i) => v.setUint8(onde + i, c.charCodeAt(0)));
  texto(0, 'RIFF');
  v.setUint32(4, CABECALHO - 8 + tamanho, true);
  texto(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, taxa, true);
  v.setUint32(28, taxa * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  texto(36, 'data');
  v.setUint32(40, tamanho, true);
  let onde = CABECALHO;
  for (const bloco of blocos) {
    wav.set(new Uint8Array(bloco), onde);
    onde += bloco.byteLength;
  }
  return wav;
}

const ALFABETO =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function emBase64(bytes: Uint8Array): string {
  const partes: string[] = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const sobra = bytes.length - i;
    const b = sobra > 1 ? bytes[i + 1] : 0;
    const c = sobra > 2 ? bytes[i + 2] : 0;
    partes.push(
      ALFABETO[Math.floor(bytes[i] / 4)] +
        ALFABETO[(bytes[i] % 4) * 16 + Math.floor(b / 16)] +
        (sobra > 1 ? ALFABETO[(b % 16) * 4 + Math.floor(c / 64)] : '=') +
        (sobra > 2 ? ALFABETO[c % 64] : '='),
    );
  }
  return partes.join('');
}
