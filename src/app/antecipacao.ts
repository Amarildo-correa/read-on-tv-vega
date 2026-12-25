import {Image} from 'react-native';

/** Quantas vezes o cache foi apagado: o que foi pedido antes disso vale de novo. */
let limpezas = 0;

export function esquecerAntecipadas(): void {
  limpezas++;
}

/** Devolve uma função que baixa antes cada foto uma única vez. */
export function criarAntecipador(): (urls: string[]) => void {
  const pedidas = new Set<string>();
  let vistas = limpezas;

  return (urls) => {
    if (vistas !== limpezas) {
      vistas = limpezas;
      pedidas.clear();
    }
    const novas = urls.filter((url) => !pedidas.has(url));
    novas.forEach((url) => {
      pedidas.add(url);
      Image.prefetch(url).catch(() => {});
    });
  };
}
