import FastImage from '@amazon-devices/react-native-fast-image';

/** Devolve uma função que baixa antes, com prioridade baixa, cada foto uma única vez. */
export function criarAntecipador(): (urls: string[]) => void {
  const pedidas = new Set<string>();

  return (urls) => {
    const novas = urls.filter((url) => !pedidas.has(url));
    if (novas.length === 0) {
      return;
    }
    novas.forEach((url) => pedidas.add(url));
    FastImage.preload(
      novas.map((uri) => ({uri, priority: FastImage.priority.low})),
    );
  };
}
