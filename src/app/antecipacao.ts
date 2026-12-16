import {Image} from 'react-native';

/** Devolve uma função que baixa antes cada foto uma única vez. */
export function criarAntecipador(): (urls: string[]) => void {
  const pedidas = new Set<string>();

  return (urls) => {
    const novas = urls.filter((url) => !pedidas.has(url));
    novas.forEach((url) => {
      pedidas.add(url);
      Image.prefetch(url).catch(() => {});
    });
  };
}
