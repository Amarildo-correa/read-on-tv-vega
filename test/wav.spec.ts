import {emBase64, emWav} from '../src/domain/wav';

const bytes = (texto: string) =>
  Uint8Array.from([...texto].map((c) => c.charCodeAt(0)));

describe('gravação de voz em arquivo', () => {
  it('codifica em base64, com e sem sobra', () => {
    expect(emBase64(bytes(''))).toBe('');
    expect(emBase64(bytes('f'))).toBe('Zg==');
    expect(emBase64(bytes('fo'))).toBe('Zm8=');
    expect(emBase64(bytes('foobar'))).toBe('Zm9vYmFy');
    expect(emBase64(Uint8Array.from([255, 254, 253, 0]))).toBe('//79AA==');
  });

  it('monta um WAV mono de 16 bits, com os blocos em ordem', () => {
    const a = new Int16Array([1, -2]).buffer;
    const b = new Int16Array([300]).buffer;
    const wav = emWav([a, b], 16000);
    const v = new DataView(wav.buffer);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF');
    expect(v.getUint32(4, true)).toBe(wav.length - 8);
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getUint32(24, true)).toBe(16000);
    expect(v.getUint32(40, true)).toBe(6);
    expect([44, 46, 48].map((o) => v.getInt16(o, true))).toEqual([1, -2, 300]);
  });
});
